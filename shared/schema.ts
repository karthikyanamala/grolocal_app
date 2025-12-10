import { sql, relations } from "drizzle-orm";
import { pgTable, text, varchar, integer, decimal, timestamp, boolean } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  phone: varchar("phone", { length: 15 }).notNull().unique(),
  name: text("name"),
  isAdmin: boolean("is_admin").default(false),
  isDeliveryStaff: boolean("is_delivery_staff").default(false),
  createdAt: timestamp("created_at").defaultNow(),
});

export const societies = pgTable("societies", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  area: text("area").notNull(),
  pincode: varchar("pincode", { length: 6 }).notNull(),
  isActive: boolean("is_active").default(true),
});

export const buildings = pgTable("buildings", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  societyId: varchar("society_id").notNull().references(() => societies.id),
  name: text("name").notNull(),
  totalFloors: integer("total_floors").default(10),
  isActive: boolean("is_active").default(true),
});

export const addresses = pgTable("addresses", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  societyId: varchar("society_id").notNull().references(() => societies.id),
  buildingNumber: text("building_number").notNull(),
  floor: text("floor").notNull(),
  doorNumber: text("door_number").notNull(),
  landmark: text("landmark"),
  deliveryInstructions: text("delivery_instructions"),
  isDefault: boolean("is_default").default(false),
});

export const mangoVarieties = pgTable("mango_varieties", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  description: text("description"),
  tasteProfile: text("taste_profile"),
  pricePerKg: decimal("price_per_kg", { precision: 10, scale: 2 }).notNull(),
  imageUrl: text("image_url"),
  farmerName: text("farmer_name"),
  isAvailable: boolean("is_available").default(true),
  isOrganic: boolean("is_organic").default(true),
  minOrderKg: integer("min_order_kg").default(1),
});

export const orders = pgTable("orders", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  addressId: varchar("address_id").notNull().references(() => addresses.id),
  status: varchar("status", { length: 50 }).notNull().default("pending"),
  totalAmount: decimal("total_amount", { precision: 10, scale: 2 }).notNull(),
  deliveryFee: decimal("delivery_fee", { precision: 10, scale: 2 }).default("0"),
  paymentMethod: varchar("payment_method", { length: 20 }).default("cod"),
  paymentStatus: varchar("payment_status", { length: 20 }).default("pending"),
  razorpayOrderId: text("razorpay_order_id"),
  razorpayPaymentId: text("razorpay_payment_id"),
  cancelledReason: text("cancelled_reason"),
  cancelledAt: timestamp("cancelled_at"),
  deliveryAssigneeId: varchar("delivery_assignee_id").references(() => users.id),
  totalMangoCount: integer("total_mango_count"),
  mangoCountPerKg: integer("mango_count_per_kg"),
  seedsUsed: integer("seeds_used").default(0),
  seedDiscount: decimal("seed_discount", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  mangoVarietyId: varchar("mango_variety_id").notNull().references(() => mangoVarieties.id),
  quantity: integer("quantity").notNull(),
  pricePerKg: decimal("price_per_kg", { precision: 10, scale: 2 }).notNull(),
});

export const otpVerifications = pgTable("otp_verifications", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  phone: varchar("phone", { length: 15 }).notNull(),
  otp: varchar("otp", { length: 6 }).notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  verified: boolean("verified").default(false),
});

export const pushTokens = pgTable("push_tokens", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  token: text("token").notNull().unique(),
  platform: varchar("platform", { length: 20 }).notNull(),
  isActive: boolean("is_active").default(true),
  createdAt: timestamp("created_at").defaultNow(),
  lastUsedAt: timestamp("last_used_at").defaultNow(),
});

export const seedWallets = pgTable("seed_wallets", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id).unique(),
  availableSeeds: integer("available_seeds").default(0).notNull(),
  totalSeedsCollected: integer("total_seeds_collected").default(0).notNull(),
  totalSeedsRedeemed: integer("total_seeds_redeemed").default(0).notNull(),
  totalAmountSaved: decimal("total_amount_saved", { precision: 10, scale: 2 }).default("0"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const seedWalletTransactions = pgTable("seed_wallet_transactions", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  userId: varchar("user_id").notNull().references(() => users.id),
  orderId: varchar("order_id").references(() => orders.id),
  type: varchar("type", { length: 20 }).notNull(),
  seedCount: integer("seed_count").notNull(),
  amountSaved: decimal("amount_saved", { precision: 10, scale: 2 }).default("0"),
  status: varchar("status", { length: 20 }).default("completed"),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow(),
});

export const seedReturns = pgTable("seed_returns", {
  id: varchar("id")
    .primaryKey()
    .default(sql`gen_random_uuid()`),
  orderId: varchar("order_id").notNull().references(() => orders.id),
  userId: varchar("user_id").notNull().references(() => users.id),
  requestedSeedCount: integer("requested_seed_count").notNull(),
  collectedSeedCount: integer("collected_seed_count"),
  status: varchar("status", { length: 20 }).default("requested"),
  pickupDate: timestamp("pickup_date"),
  collectedBy: varchar("collected_by").references(() => users.id),
  collectedAt: timestamp("collected_at"),
  notes: text("notes"),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

export const seedWalletsRelations = relations(seedWallets, ({ one, many }) => ({
  user: one(users, { fields: [seedWallets.userId], references: [users.id] }),
  transactions: many(seedWalletTransactions),
}));

export const seedWalletTransactionsRelations = relations(seedWalletTransactions, ({ one }) => ({
  user: one(users, { fields: [seedWalletTransactions.userId], references: [users.id] }),
  order: one(orders, { fields: [seedWalletTransactions.orderId], references: [orders.id] }),
}));

export const seedReturnsRelations = relations(seedReturns, ({ one }) => ({
  order: one(orders, { fields: [seedReturns.orderId], references: [orders.id] }),
  user: one(users, { fields: [seedReturns.userId], references: [users.id] }),
  collector: one(users, { fields: [seedReturns.collectedBy], references: [users.id] }),
}));

export const usersRelations = relations(users, ({ many, one }) => ({
  addresses: many(addresses),
  orders: many(orders),
  seedWallet: one(seedWallets),
  seedReturns: many(seedReturns),
}));

export const societiesRelations = relations(societies, ({ many }) => ({
  addresses: many(addresses),
  buildings: many(buildings),
}));

export const buildingsRelations = relations(buildings, ({ one }) => ({
  society: one(societies, { fields: [buildings.societyId], references: [societies.id] }),
}));

export const addressesRelations = relations(addresses, ({ one }) => ({
  user: one(users, { fields: [addresses.userId], references: [users.id] }),
  society: one(societies, { fields: [addresses.societyId], references: [societies.id] }),
}));

export const ordersRelations = relations(orders, ({ one, many }) => ({
  user: one(users, { fields: [orders.userId], references: [users.id] }),
  address: one(addresses, { fields: [orders.addressId], references: [addresses.id] }),
  items: many(orderItems),
}));

export const orderItemsRelations = relations(orderItems, ({ one }) => ({
  order: one(orders, { fields: [orderItems.orderId], references: [orders.id] }),
  mangoVariety: one(mangoVarieties, { fields: [orderItems.mangoVarietyId], references: [mangoVarieties.id] }),
}));

export const insertUserSchema = createInsertSchema(users).pick({
  phone: true,
  name: true,
});

export const insertSocietySchema = createInsertSchema(societies).pick({
  name: true,
  area: true,
  pincode: true,
});

export const insertBuildingSchema = createInsertSchema(buildings).pick({
  societyId: true,
  name: true,
  totalFloors: true,
});

export const insertAddressSchema = createInsertSchema(addresses).pick({
  userId: true,
  societyId: true,
  buildingNumber: true,
  floor: true,
  doorNumber: true,
  landmark: true,
  deliveryInstructions: true,
});

export const insertMangoVarietySchema = createInsertSchema(mangoVarieties).pick({
  name: true,
  description: true,
  tasteProfile: true,
  pricePerKg: true,
  imageUrl: true,
  farmerName: true,
});

export const insertOrderSchema = createInsertSchema(orders).pick({
  userId: true,
  addressId: true,
  totalAmount: true,
  deliveryFee: true,
  paymentMethod: true,
  paymentStatus: true,
});

export const insertOrderItemSchema = createInsertSchema(orderItems).pick({
  orderId: true,
  mangoVarietyId: true,
  quantity: true,
  pricePerKg: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type Society = typeof societies.$inferSelect;
export type Building = typeof buildings.$inferSelect;
export type InsertBuilding = z.infer<typeof insertBuildingSchema>;
export type Address = typeof addresses.$inferSelect;
export type MangoVariety = typeof mangoVarieties.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type InsertSociety = z.infer<typeof insertSocietySchema>;
export type InsertAddress = z.infer<typeof insertAddressSchema>;
export type InsertMangoVariety = z.infer<typeof insertMangoVarietySchema>;
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;

export const insertPushTokenSchema = createInsertSchema(pushTokens).pick({
  userId: true,
  token: true,
  platform: true,
});

export const insertSeedWalletSchema = createInsertSchema(seedWallets).pick({
  userId: true,
});

export const insertSeedWalletTransactionSchema = createInsertSchema(seedWalletTransactions).pick({
  userId: true,
  orderId: true,
  type: true,
  seedCount: true,
  amountSaved: true,
  description: true,
});

export const insertSeedReturnSchema = createInsertSchema(seedReturns).pick({
  orderId: true,
  userId: true,
  requestedSeedCount: true,
  notes: true,
});

export type PushToken = typeof pushTokens.$inferSelect;
export type InsertPushToken = z.infer<typeof insertPushTokenSchema>;
export type SeedWallet = typeof seedWallets.$inferSelect;
export type InsertSeedWallet = z.infer<typeof insertSeedWalletSchema>;
export type SeedWalletTransaction = typeof seedWalletTransactions.$inferSelect;
export type InsertSeedWalletTransaction = z.infer<typeof insertSeedWalletTransactionSchema>;
export type SeedReturn = typeof seedReturns.$inferSelect;
export type InsertSeedReturn = z.infer<typeof insertSeedReturnSchema>;
