// lib/providers/auth_provider.dart
import 'dart:async';

import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:firebase_auth/firebase_auth.dart' as fb_auth;
import 'package:cloud_firestore/cloud_firestore.dart';

import '../models/user.dart';
import '../services/api_service.dart';
import '../services/storage_service.dart';

/// Storage service provider must be overridden in main.dart with the
/// initialized StorageService instance.
final storageServiceProvider = Provider<StorageService>((ref) {
  throw UnimplementedError("StorageService must be initialized first");
});

class AuthState {
  final User? user;
  final bool isLoading;
  final String? error;
  final bool isOnboardingComplete;

  AuthState({
    this.user,
    this.isLoading = false,
    this.error,
    this.isOnboardingComplete = false,
  });

  bool get isAuthenticated => user != null;

  // sentinel to detect "argument omitted" for nullable fields
  static const _noUser = Object();

  /// copyWith supports explicitly setting [user] = null by passing user: null.
  /// If you omit the `user` parameter, the existing user value is preserved.
  AuthState copyWith({
    Object? user = _noUser, // use Object sentinel
    bool? isLoading,
    String? error,
    bool? isOnboardingComplete,
  }) {
    final User? resolvedUser = (identical(user, _noUser)) ? this.user : user as User?;
    return AuthState(
      user: resolvedUser,
      isLoading: isLoading ?? this.isLoading,
      error: error,
      isOnboardingComplete: isOnboardingComplete ?? this.isOnboardingComplete,
    );
  }

  @override
  String toString() {
    return 'AuthState(user=${user?.id}, loading=$isLoading, onboard=$isOnboardingComplete, error=$error)';
  }
}

/// AuthNotifier manages auth state, syncs with Firebase Auth/Firestore,
/// and persists a local cached user + onboarding flag via StorageService.
class AuthNotifier extends StateNotifier<AuthState> {
  final ApiService _api;
  final StorageService _storage;
  final fb_auth.FirebaseAuth _auth = fb_auth.FirebaseAuth.instance;
  final FirebaseFirestore _db = FirebaseFirestore.instance;

  // optional stream for other parts of the app that rely on auth changes
  final StreamController<AuthState> _controller = StreamController<AuthState>.broadcast();
  Stream<AuthState> get stream => _controller.stream;

  // listen to firebase auth changes so we keep app state in sync
  StreamSubscription<fb_auth.User?>? _fbAuthSub;

  // temporary store for verification id during phone auth
  String? _verificationId;

  // Start in loading=true so router can show splash until we've initialized
  AuthNotifier(this._api, this._storage) : super(AuthState(isLoading: true)) {
    _init();
    _fbAuthSub = _auth.authStateChanges().listen(_onFirebaseAuthChanged);
  }

  void _log(String s) => // simple helper for local debugging
      // ignore: avoid_print
      print('[AuthNotifier] $s');

  void _setState(AuthState s) {
    state = s;
    try {
      _controller.add(s);
    } catch (_) {}
    _log('state -> $s');
  }

  @override
  void dispose() {
    try {
      _fbAuthSub?.cancel();
    } catch (_) {}
    try {
      _controller.close();
    } catch (_) {}
    super.dispose();
  }

  /// Called when firebase auth emits a change (sign-in / sign-out).
  void _onFirebaseAuthChanged(fb_auth.User? fbUser) async {
    try {
      _log('Firebase auth change -> fbUser=${fbUser?.uid}');
      if (fbUser == null) {
        // user signed out in Firebase -> clear local cached user but keep onboarding flag
        // Now copyWith supports explicit null for user.
        _setState(state.copyWith(user: null, isLoading: false));
        return;
      }

      // fetch Firestore user doc (if present) and sync local storage
      final doc = await _db.collection('users').doc(fbUser.uid).get();
      if (doc.exists && doc.data() != null) {
        final remoteUser = User.fromJson(doc.data()!);
        await _storage.saveUser(remoteUser);

        if (remoteUser.name != null && remoteUser.name!.isNotEmpty) {
          await _storage.setOnboardingComplete();
        }

        _setState(state.copyWith(
          user: remoteUser,
          isOnboardingComplete: remoteUser.name != null && remoteUser.name!.isNotEmpty,
          isLoading: false,
        ));
        _log('firebase -> synced remote user ${remoteUser.id}');
      } else {
        // remote doc missing: keep minimal user (so app knows signed in)
        final minimal = User(
          id: fbUser.uid,
          phone: fbUser.phoneNumber ?? '',
          name: null,
          isAdmin: false,
          isDeliveryStaff: false,
        );
        await _storage.saveUser(minimal);
        _setState(state.copyWith(user: minimal, isLoading: false));
        _log('firebase -> created minimal user ${minimal.id}');
      }
    } catch (e, st) {
      _log('_onFirebaseAuthChanged error: $e\n$st');
      _setState(state.copyWith(error: e.toString(), isLoading: false));
    }
  }

  /// Initialization: read cached user & onboarding flag, then validate with Firebase
  Future<void> _init() async {
    _log('_init() start');
    try {
      final savedUser = _storage.getUser();
      final onboard = _storage.isOnboardingComplete();
      _log('cache -> user=${savedUser?.id} onboard=$onboard');

      // reflect cached user immediately so UI can show something quickly,
      // but keep loading true until we confirm firebase state.
      _setState(state.copyWith(user: savedUser, isOnboardingComplete: onboard, isLoading: true));

      // if firebase already has signed-in user, sync from Firestore
      final fbUser = _auth.currentUser;
      _log('firebase currentUser -> ${fbUser?.uid}');
      if (fbUser != null) {
        final doc = await _db.collection('users').doc(fbUser.uid).get();
        if (doc.exists && doc.data() != null) {
          final remoteUser = User.fromJson(doc.data()!);
          await _storage.saveUser(remoteUser);
          if (remoteUser.name != null && remoteUser.name!.isNotEmpty) {
            await _storage.setOnboardingComplete();
          }

          _setState(state.copyWith(
            user: remoteUser,
            isOnboardingComplete: remoteUser.name != null && remoteUser.name!.isNotEmpty,
            isLoading: false,
          ));
          _log('init synced remote user ${remoteUser.id}');
          return;
        }
      }

      // nothing else -> finish init (cached user or null will stay)
      _setState(state.copyWith(isLoading: false));
      _log('_init() done (no firebase user)');
    } catch (e, st) {
      _log('_init error: $e\n$st');
      _setState(state.copyWith(error: e.toString(), isLoading: false));
    }
  }

  // -----------------------
  // SEND OTP
  // -----------------------
  Future<void> sendOtp(String phone) async {
    _setState(state.copyWith(isLoading: true, error: null));
    try {
      await _auth.verifyPhoneNumber(
        phoneNumber: phone,
        timeout: const Duration(seconds: 60),
        verificationCompleted: (cred) async {
          await _auth.signInWithCredential(cred);
        },
        verificationFailed: (e) {
          _setState(state.copyWith(isLoading: false, error: e.message));
        },
        codeSent: (id, _) {
          _verificationId = id;
          _setState(state.copyWith(isLoading: false));
        },
        codeAutoRetrievalTimeout: (id) {
          _verificationId = id;
        },
      );
    } catch (e) {
      _setState(state.copyWith(isLoading: false, error: e.toString()));
      rethrow;
    }
  }

  // -----------------------
  // VERIFY OTP
  // -----------------------
  Future<User> verifyOtp(String phone, String otp, {String? verificationId}) async {
    _setState(state.copyWith(isLoading: true, error: null));
    try {
      if (_verificationId == null || _verificationId!.isEmpty) {
        if (verificationId != null && verificationId.isNotEmpty) {
          _verificationId = verificationId;
        } else {
          throw Exception("Verification ID missing");
        }
      }

      final credential = fb_auth.PhoneAuthProvider.credential(
        verificationId: _verificationId!,
        smsCode: otp,
      );

      final result = await _auth.signInWithCredential(credential);
      final fbUser = result.user!;
      final docRef = _db.collection('users').doc(fbUser.uid);

      final docSnap = await docRef.get();

      late User appUser;

      if (!docSnap.exists) {
        // new user -> create doc
        appUser = User(
          id: fbUser.uid,
          phone: phone,
          name: null,
          isAdmin: false,
          isDeliveryStaff: false,
        );
        await docRef.set(appUser.toJson());
      } else {
        appUser = User.fromJson(docSnap.data()!);
      }

      // save local + persist onboarding if user has name
      await _storage.saveUser(appUser);
      if (appUser.name != null && appUser.name!.isNotEmpty) {
        await _storage.setOnboardingComplete();
      }

      _setState(state.copyWith(user: appUser, isLoading: false, isOnboardingComplete: appUser.name != null && appUser.name!.isNotEmpty));

      // clear verification id
      _verificationId = null;
      return appUser;
    } catch (e) {
      _setState(state.copyWith(isLoading: false, error: e.toString()));
      rethrow;
    }
  }

  // -----------------------
  // UPDATE NAME (and mark onboarding complete)
  // -----------------------
  Future<void> updateUserName(String name) async {
    final current = state.user;
    if (current == null) return;
    _setState(state.copyWith(isLoading: true, error: null));
    try {
      final updated = current.copyWith(name: name);
      await _db.collection('users').doc(current.id).update(updated.toJson());
      await _storage.saveUser(updated);
      await _storage.setOnboardingComplete(); // persist flag
      _setState(state.copyWith(user: updated, isLoading: false, isOnboardingComplete: true));
    } catch (e) {
      _setState(state.copyWith(isLoading: false, error: e.toString()));
      rethrow;
    }
  }

  // -----------------------
  // TOGGLE ADMIN STATUS
  // -----------------------
  Future<void> toggleAdminStatus() async {
    final current = state.user;
    if (current == null) return;
    _setState(state.copyWith(isLoading: true, error: null));
    try {
      final newAdmin = !current.isAdmin;
      final updated = current.copyWith(isAdmin: newAdmin);
      await _db.collection('users').doc(current.id).update({'isAdmin': updated.isAdmin});
      await _storage.saveUser(updated);
      _setState(state.copyWith(user: updated, isLoading: false));
    } catch (e) {
      _setState(state.copyWith(isLoading: false, error: e.toString()));
      rethrow;
    }
  }

  Future<void> completeOnboarding() async {
    await _storage.setOnboardingComplete();
    _setState(state.copyWith(isOnboardingComplete: true));
  }

  /// LOGOUT: sign out from Firebase, clear cached user, clear verificationId,
  /// ensure loading = false so router leaves splash; preserve onboarding flag.
  Future<void> logout() async {
    _log('logout() start');
    try {
      await _auth.signOut();
      _log('Firebase signOut succeeded');
    } catch (e) {
      _log('Firebase signOut error: $e');
    }

    // clear only cached user (we preserve onboarding flag so pre-login users won't be shown onboarding repeatedly)
    await _storage.clearUser();
    _log('StorageService.clearUser succeeded');

    // clear OTP state
    _verificationId = null;

    // set user = null and isLoading = false so router redirects immediately.
    // use copyWith with explicit null (works now)
    _setState(state.copyWith(user: null, isLoading: false));

    _log('logout() finished -> state: $state');
  }
}

/// Provider for AuthNotifier
final authProvider = StateNotifierProvider<AuthNotifier, AuthState>((ref) {
  final api = ref.read(apiServiceProvider);
  final storage = ref.read(storageServiceProvider);
  return AuthNotifier(api, storage);
});