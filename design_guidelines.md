# GroLocal Mango Delivery App - Design Guidelines

## Architecture Decisions

### Authentication
**Required**: Yes - multi-user marketplace with order sync
- **Primary Method**: Mobile Number + SMS OTP (Twilio or equivalent SMS service)
- **Flow**:
  1. Welcome screen with phone number input (country code +91 locked for India)
  2. OTP verification screen (6-digit code with resend timer)
  3. First-time users: Name capture screen (farmer welcome message)
  4. Auto-login on subsequent sessions using stored token
- **Account Management**:
  - Profile screen includes: name, phone number (non-editable), saved addresses
  - Logout with confirmation alert
  - Delete account nested under Settings > Account > Delete with double confirmation

### Navigation Architecture
**Root Navigation**: Tab Bar (4 tabs) + Floating Action Button

**Tab Structure**:
1. **Home** - Browse mango varieties
2. **Cart** - Current order items (Floating Action Button shows badge count)
3. **Orders** - Order history and tracking
4. **Profile** - Account settings and addresses

**Navigation Stacks**:
- Home Stack: Browse → Mango Detail → Society Selection → Address Form
- Cart Stack: Cart → Checkout → Payment → Order Confirmation
- Orders Stack: Orders List → Order Detail
- Profile Stack: Profile → Edit Profile, Manage Addresses, Settings

**Modal Screens**: 
- Mango variety filter bottom sheet
- Address selection modal (society picker)
- Payment processing overlay

---

## Screen Specifications

### 1. Splash & Onboarding
**Splash Screen**:
- Full-screen mango-themed gradient (sunrise yellow to orange)
- GroLocal wordmark centered
- Tagline: "Farm Fresh, Direct to You"

**Onboarding (3 screens)**:
1. Hero: Farmer holding mangoes - "Direct from Our Farms"
2. Quality: Premium mangoes illustration - "Organic & Sun-Protected"
3. Fair Trade: Happy farmer + customer - "Fair Prices for Everyone"
- Skip button (top-right)
- Dot pagination indicators
- "Get Started" button on final screen

### 2. Phone Authentication Screens
**Phone Input**:
- Header: "Welcome to GroLocal"
- Subheader: "India's Premium Mango Marketplace"
- Input: Large phone number field (+91 prefix locked, 10-digit input)
- CTA: "Send OTP" (full-width button)
- Footer: Terms & Privacy links

**OTP Verification**:
- Header: "Verify Your Number"
- Subheader: "Code sent to +91 XXXXX XXXXX"
- 6-digit OTP input boxes (auto-focus)
- Resend timer: "Resend OTP in 0:30"
- Auto-verify on 6th digit entry

### 3. Home - Browse Mangoes
**Layout**:
- Custom transparent header with search bar and filter icon (right)
- Top safe inset: headerHeight + Spacing.xl
- Bottom safe inset: tabBarHeight + Spacing.xl
- Scrollable content

**Components**:
- **Hero Banner**: Seasonal message carousel (e.g., "Alphonso Season is Here!")
- **Category Pills**: Horizontal scroll (Alphonso, Kesar, Dasheri, Totapuri, Langra, etc.)
- **Mango Grid**: 2-column grid of mango cards
  - Each card: Mango image, variety name, price/kg, farmer badge, "Add to Cart" button
  - Card has subtle shadow: shadowOffset (0, 2), shadowOpacity 0.08, shadowRadius 4
- **Farmer Benefits Banner**: "Why Buy Direct?" expandable section

### 4. Mango Detail Screen
**Layout**:
- Custom header with back button (left), share icon (right)
- Top inset: headerHeight + Spacing.xl
- Scrollable content
- Floating "Add to Cart" button at bottom (with subtle shadow)

**Components**:
- Hero image carousel (3-4 mango photos)
- Variety name (large heading)
- Price per kg (prominent)
- Farmer info card: "Grown by [Farmer Name]" with avatar
- Description: Taste profile, texture, best use
- Benefits section: Icons for organic, sun-protected, fresh
- Quantity selector: Stepper (1kg, 2kg, 3kg, etc.)
- Reviews/ratings (future placeholder)

### 5. Cart (Floating Action Button from any tab)
**Layout**:
- Standard header: "My Cart" with clear all (right)
- Top inset: Spacing.xl
- Bottom inset: Spacing.xl (above fixed checkout bar)
- Scrollable list

**Components**:
- Cart item cards: Mango image, variety, quantity stepper, price, remove icon
- Empty state: Illustration with "Your cart is empty"
- Fixed bottom bar (above tab bar):
  - Total amount
  - "Proceed to Checkout" button (full-width, elevated)

### 6. Society & Address Selection
**Society Selection Screen**:
- Search bar at top
- Filterable list of societies (database-driven)
- Each item: Society name, area, pin
- Selection triggers address form

**Address Form Screen**:
- Header: Back button, "Save Address"
- Form fields (non-scrollable, fixed):
  - Society name (pre-filled, disabled)
  - Building number/name
  - Floor number
  - Door/Flat number
  - Landmark (optional)
  - Delivery instructions (optional)
- Save button in header (right)

### 7. Checkout & Payment
**Checkout Screen**:
- Header: "Checkout"
- Delivery address card (tap to change)
- Order summary: Item list, subtotal, delivery fee, total
- Payment method selector (Razorpay logo)
- "Place Order" button (full-width, bottom)

**Razorpay Integration**:
- Opens Razorpay SDK modal
- Success → Order Confirmation screen
- Failure → Error alert, return to checkout

**Order Confirmation**:
- Success animation (checkmark with mango illustration)
- Order ID prominently displayed
- "View Order Details" button
- "Continue Shopping" button

### 8. Orders - History & Tracking
**Layout**:
- Header: "My Orders" with filter icon (right)
- Top inset: Spacing.xl
- Bottom inset: tabBarHeight + Spacing.xl
- Scrollable list

**Components**:
- Filter chips: All, Pending, Delivered
- Order cards (reverse chronological):
  - Order ID, date, total amount
  - Status badge (color-coded: yellow=pending, blue=processing, green=out for delivery, gray=delivered)
  - Mango varieties purchased (thumbnail grid)
  - "Track Order" / "View Details" button
- Empty state: "No orders yet"

**Order Detail Screen**:
- Header: Back button, Order ID
- Status timeline (vertical stepper):
  - Order Placed ✓
  - Processing
  - Out for Delivery
  - Delivered
- Items list
- Delivery address
- Payment details
- Invoice download (future)

### 9. Profile
**Layout**:
- Custom header: Avatar, Name, Phone number
- Top inset: headerHeight + Spacing.xl
- Bottom inset: tabBarHeight + Spacing.xl
- Scrollable content

**Components**:
- Profile card: Editable avatar, name, phone (non-editable)
- Menu items:
  - Manage Addresses
  - Order History (deep link to Orders tab)
  - Notifications Settings
  - About GroLocal
  - Terms & Privacy
  - Help & Support
  - Logout (red text)
- Settings > Account > Delete Account (nested, double confirmation)

---

## Design System

### Color Palette (Premium Summer/Mango Theme)
**Primary Colors**:
- Mango Yellow: #FFB800 (primary actions, highlights)
- Sunset Orange: #FF8C42 (accents, CTA buttons)
- Farm Green: #4CAF50 (success states, organic badges)

**Neutrals**:
- Background: #FFFEF9 (warm white)
- Surface: #FFFFFF
- Text Primary: #2D2D2D
- Text Secondary: #757575
- Border: #E8E8E8

**Status Colors**:
- Pending: #FFB800 (yellow)
- Processing: #2196F3 (blue)
- Out for Delivery: #FF8C42 (orange)
- Delivered: #4CAF50 (green)
- Error: #F44336 (red)

### Typography
- **Headings**: SF Pro Display (iOS) / Roboto (Android), Bold
  - H1: 28px
  - H2: 22px
  - H3: 18px
- **Body**: SF Pro Text (iOS) / Roboto (Android), Regular
  - Body: 16px
  - Small: 14px
  - Caption: 12px
- **Buttons**: 16px, Semibold

### Spacing Scale
- xs: 4px
- sm: 8px
- md: 12px
- lg: 16px
- xl: 24px
- xxl: 32px

### Component Styles
**Buttons**:
- Primary: Mango Yellow background, rounded 12px, height 50px
- Secondary: White background with Sunset Orange border
- Text buttons: No background, Sunset Orange text
- All buttons have press state: opacity 0.8

**Cards**:
- Background: White
- Border radius: 16px
- Shadow: shadowOffset (0, 2), shadowOpacity 0.08, shadowRadius 4
- Padding: Spacing.lg

**Floating Action Button (Cart)**:
- Background: Sunset Orange
- Size: 56px circle
- Badge: Small red circle with item count
- Shadow: shadowOffset (0, 2), shadowOpacity 0.10, shadowRadius 2
- Position: Bottom-right, 16px from edges + safe area

**Inputs**:
- Border: 1px solid #E8E8E8
- Border radius: 12px
- Height: 48px
- Focus state: Border color Mango Yellow

### Icons
- Use Feather icons from @expo/vector-icons
- Size: 24px (standard), 20px (small)
- Color: Match text hierarchy

### Critical Assets
1. **Mango Variety Photos** (8-10 varieties):
   - Alphonso, Kesar, Dasheri, Totapuri, Langra, Banganapalli, Safeda, Chausa
   - High-quality, consistent lighting, white/natural background
   - Generate premium product photography style
2. **Farmer Avatars** (3-5 preset options):
   - Illustrated farmer portraits with warm, friendly expressions
   - Diverse representation
   - Mango/farm-themed backgrounds
3. **Onboarding Illustrations**:
   - Farmer with mangoes
   - Premium mango close-up
   - Farmer + customer exchange
4. **Empty State Illustrations**:
   - Empty cart: Basket with mango outline
   - No orders: Delivery box with mango
5. **Logo & Branding**:
   - GroLocal wordmark (modern, friendly serif/sans-serif combo)
   - Mango icon/symbol for app icon
6. **Success Animations**:
   - Order confirmation: Animated checkmark with mango

### Accessibility
- Minimum touch target: 44x44px
- Color contrast ratio 4.5:1 for text
- Form labels and placeholders clearly distinguish
- Loading states for async operations (payment, OTP)
- Error messages inline with form fields

---

## Admin App (Simplified Specs)
- **Auth**: Same mobile OTP flow with admin flag
- **Navigation**: Drawer (Orders, Analytics, Society Management, Settings)
- **Key Screens**:
  - Order Dashboard: Filters (date, time, variety), batch actions
  - Order Detail: Full customer info, update status dropdown
  - Society Manager: Add/edit societies
- **Design**: Functional, clean UI - focus on data density over premium feel