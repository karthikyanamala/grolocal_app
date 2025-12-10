# GroLocal - Mango Delivery App

## Overview

GroLocal is a farm-to-door mango delivery mobile application with two frontend implementations:
1. **Production**: Expo/React Native app in `client/` directory (fully functional)
2. **In Development**: Flutter app in `flutter_app/` directory (migration in progress)

Both frontends connect to the same Express.js backend and PostgreSQL database. The app connects organic mango farmers directly with consumers in Bangalore, enabling society-based delivery. Users can browse mango varieties, manage delivery addresses tied to housing societies, place orders, and track deliveries. The platform supports customer, admin, and delivery staff roles with phone-based OTP authentication.

## User Preferences

Preferred communication style: Simple, everyday language.

## Flutter Migration Status (Feature Parity Achieved)

### Completed Features
- **Project setup**: Flutter 3.22+ with go_router, flutter_riverpod, dio
- **Core theme**: `flutter_app/lib/core/theme/app_colors.dart` - Premium mango theme (#FFB800 primary, #FF8C42 accent)
- **Models**: User, MangoVariety, Society, Address, Order, CartItem, SeedWallet, SeedReturn, SeedTransaction - matching backend schema with nested user/address data support
- **Services**: ApiService with all backend endpoints including seed wallet/returns, payment, delivery, and notifications
- **Providers**: Riverpod providers for auth, cart, mangoes, orders, addresses, seed wallet, delivery orders
- **Screens**: All screens matching React Native app:
  - Onboarding, Auth (phone/OTP/name)
  - Home, Mango Detail
  - Cart, Checkout, Razorpay Payment (WebView-based)
  - Orders, Order Detail, Order Success
  - Profile, Addresses, Add Address
  - Admin (order management, status updates, delivery assignment, mango count processing)
  - Admin Seed Returns (pickup scheduling, collection workflow)
  - Delivery Dashboard (order listing, mark as delivered)
  - Seed Wallet, My Seed Returns

### Remaining Work (Production Readiness)
- Firebase Cloud Messaging (FCM) setup for push notifications (requires Firebase project configuration)
- End-to-end testing of all flows
- iOS/Android native builds

### Flutter Project Structure
```
flutter_app/
├── lib/
│   ├── core/
│   │   ├── theme/app_colors.dart
│   │   └── constants/ (spacing.dart, api_constants.dart)
│   ├── models/ (user, mango, society, address, order, cart_item, seed_wallet, seed_return)
│   ├── services/ (api_service, storage_service, notification_service)
│   ├── providers/ (auth, cart, mango, order, address, seed_wallet)
│   ├── screens/
│   │   ├── onboarding/, auth/ (phone, otp, name)
│   │   ├── home/ (home, mango_detail)
│   │   ├── cart/ (cart, checkout, razorpay_checkout)
│   │   ├── orders/ (orders, order_detail, order_success)
│   │   ├── profile/ (profile, addresses, add_address)
│   │   ├── admin/ (admin, admin_seed_returns)
│   │   ├── delivery/ (delivery_dashboard)
│   │   └── seed/ (seed_wallet, my_seed_returns)
│   ├── widgets/ (app_button, mango_card, order_status_badge)
│   ├── router.dart
│   └── main.dart
└── pubspec.yaml
```

## System Architecture

### React Native Frontend (Production)
- **Framework**: Expo SDK 54 with React Native 0.81, using the new architecture
- **Navigation**: React Navigation v7 with a hybrid structure - bottom tab navigator for main sections (Home, Orders, Profile, Admin) wrapped in a native stack navigator for modal/detail screens
- **State Management**: React Context for auth and cart state, TanStack Query for server state with caching
- **Styling**: Custom theming system with light/dark mode support via `useTheme` hook, constants defined in `client/constants/theme.ts`
- **Animations**: React Native Reanimated for gesture-based animations and transitions
- **Path Aliases**: `@/` maps to `client/`, `@shared/` maps to `shared/`

### Backend Architecture
- **Framework**: Express.js with TypeScript, compiled via TSX for development
- **Database**: PostgreSQL with Drizzle ORM, schema defined in `shared/schema.ts`
- **API Design**: RESTful endpoints under `/api/` prefix, CORS configured for Replit domains
- **Build**: esbuild bundles server code to `server_dist/` for production

### Authentication System
- **Method**: Phone number + 6-digit SMS OTP verification
- **Flow**: Phone input → OTP verification → Name capture (first-time) → Main app
- **Storage**: User session persisted in AsyncStorage, OTP records stored in database with expiration
- **Admin Access**: Toggle in profile screen sets `isAdmin` flag, enabling admin tab

### Data Models
Core entities in `shared/schema.ts`:
- **Users**: id, phone, name, isAdmin
- **Societies**: Housing complexes with name, area, pincode (delivery zones)
- **Addresses**: User addresses linked to societies with building/floor/door details
- **MangoVarieties**: Product catalog with pricing, farmer info, organic status
- **Orders**: User orders with status tracking and Razorpay payment integration
- **OrderItems**: Line items linking orders to mango varieties
- **OtpVerifications**: Temporary OTP storage with expiration

### Onboarding Flow
- **Location**: `client/screens/OnboardingScreen.tsx`
- **Slides**: 4 onboarding slides highlighting farmer-direct benefits (Farm Fresh Mangoes, Farmer Direct Pricing, Society Delivery, Quality Guaranteed)
- **Storage**: Onboarding completion stored in AsyncStorage with key `@grolocal_onboarding_complete`
- **Flow**: Onboarding screens → Phone authentication → Main app

### Push Notifications
- **Client**: `client/lib/notifications.ts`, `client/hooks/useNotifications.ts`
- **Server**: `server/notifications.ts` uses expo-server-sdk to send push notifications
- **Database**: `push_tokens` table stores Expo push tokens per user
- **Flow**: User enables notifications → Token registered with server → Order status change triggers server-side push notification
- **Note**: Push notifications work on native devices via Expo Go; web shows "not available" message

### Payment Integration
- **Provider**: Razorpay for online payments
- **Methods**: Cash on Delivery (COD) and Razorpay online payment
- **Flow**: Order created → Razorpay order generated → Web browser payment → Callback verification

## External Dependencies

### Third-Party Services
- **Razorpay**: Payment gateway (requires `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` environment variables)
- **SMS Provider**: OTP delivery (currently logs to console in development, needs Twilio or equivalent integration for production)

### Database
- **PostgreSQL**: Primary database, connection via `DATABASE_URL` environment variable
- **Drizzle Kit**: Schema migrations stored in `migrations/` directory, push with `npm run db:push`

### Key NPM Packages
- `expo-linear-gradient`, `expo-blur`, `expo-haptics`: UI effects
- `expo-web-browser`: Razorpay payment flow
- `@react-native-async-storage/async-storage`: Local persistence
- `react-native-keyboard-controller`: Keyboard-aware form handling
- `pg`: PostgreSQL driver for Node.js

### Environment Variables Required
- `DATABASE_URL`: PostgreSQL connection string
- `RAZORPAY_KEY_ID`: Razorpay API key
- `RAZORPAY_KEY_SECRET`: Razorpay secret key
- `EXPO_PUBLIC_DOMAIN`: Frontend API base URL (auto-set on Replit)