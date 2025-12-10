import {
  users, societies, buildings, addresses, mangoVarieties, orders, orderItems, otpVerifications, pushTokens,
  seedWallets, seedWalletTransactions, seedReturns,
  type User, type Society, type Building, type Address, type MangoVariety, type Order, type OrderItem, type PushToken,
  type SeedWallet, type SeedWalletTransaction, type SeedReturn,
  type InsertUser, type InsertSociety, type InsertBuilding, type InsertAddress, type InsertMangoVariety, type InsertOrder, type InsertOrderItem, type InsertPushToken
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, gte, lte, sql } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByPhone(phone: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined>;
  
  getSocieties(): Promise<Society[]>;
  getSociety(id: string): Promise<Society | undefined>;
  createSociety(society: InsertSociety): Promise<Society>;
  
  getBuildingsBySociety(societyId: string): Promise<Building[]>;
  createBuilding(building: InsertBuilding): Promise<Building>;
  
  getAddresses(userId: string): Promise<Address[]>;
  getAddress(id: string): Promise<Address | undefined>;
  createAddress(address: InsertAddress): Promise<Address>;
  updateAddress(id: string, data: Partial<InsertAddress>): Promise<Address | undefined>;
  deleteAddress(id: string): Promise<void>;
  
  getMangoVarieties(): Promise<MangoVariety[]>;
  getMangoVariety(id: string): Promise<MangoVariety | undefined>;
  createMangoVariety(mango: InsertMangoVariety): Promise<MangoVariety>;
  
  getOrders(userId: string): Promise<Order[]>;
  getAllOrders(filters?: { startDate?: Date; endDate?: Date; status?: string }): Promise<Order[]>;
  getOrder(id: string): Promise<Order | undefined>;
  createOrder(order: InsertOrder): Promise<Order>;
  updateOrderStatus(id: string, status: string): Promise<Order | undefined>;
  updateOrderPayment(id: string, razorpayOrderId: string, razorpayPaymentId: string): Promise<Order | undefined>;
  updateOrderPaymentStatus(id: string, paymentStatus: string): Promise<Order | undefined>;
  cancelOrder(id: string, reason: string): Promise<Order | undefined>;
  assignDeliveryStaff(orderId: string, staffId: string | null): Promise<Order | undefined>;
  getDeliveryStaff(): Promise<User[]>;
  getDeliveryOrders(staffId: string): Promise<Order[]>;
  
  getOrderItems(orderId: string): Promise<OrderItem[]>;
  createOrderItem(item: InsertOrderItem): Promise<OrderItem>;
  
  createOtp(phone: string, otp: string, expiresAt: Date): Promise<void>;
  verifyOtp(phone: string, otp: string): Promise<boolean>;
  
  getPushTokens(userId: string): Promise<PushToken[]>;
  registerPushToken(token: InsertPushToken): Promise<PushToken>;
  deactivatePushToken(token: string): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user || undefined;
  }

  async getUserByPhone(phone: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.phone, phone));
    return user || undefined;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db.insert(users).values(insertUser).returning();
    return user;
  }

  async updateUser(id: string, data: Partial<InsertUser>): Promise<User | undefined> {
    const [user] = await db.update(users).set(data).where(eq(users.id, id)).returning();
    return user || undefined;
  }

  async getSocieties(): Promise<Society[]> {
    return db.select().from(societies).where(eq(societies.isActive, true));
  }

  async getSociety(id: string): Promise<Society | undefined> {
    const [society] = await db.select().from(societies).where(eq(societies.id, id));
    return society || undefined;
  }

  async createSociety(society: InsertSociety): Promise<Society> {
    const [created] = await db.insert(societies).values(society).returning();
    return created;
  }

  async getBuildingsBySociety(societyId: string): Promise<Building[]> {
    return db.select().from(buildings).where(
      and(eq(buildings.societyId, societyId), eq(buildings.isActive, true))
    );
  }

  async createBuilding(building: InsertBuilding): Promise<Building> {
    const [created] = await db.insert(buildings).values(building).returning();
    return created;
  }

  async getAddresses(userId: string): Promise<Address[]> {
    return db.select().from(addresses).where(eq(addresses.userId, userId));
  }

  async getAddress(id: string): Promise<Address | undefined> {
    const [address] = await db.select().from(addresses).where(eq(addresses.id, id));
    return address || undefined;
  }

  async createAddress(address: InsertAddress): Promise<Address> {
    const [created] = await db.insert(addresses).values(address).returning();
    return created;
  }

  async updateAddress(id: string, data: Partial<InsertAddress>): Promise<Address | undefined> {
    const [updated] = await db.update(addresses).set(data).where(eq(addresses.id, id)).returning();
    return updated || undefined;
  }

  async deleteAddress(id: string): Promise<void> {
    await db.delete(addresses).where(eq(addresses.id, id));
  }

  async getMangoVarieties(): Promise<MangoVariety[]> {
    return db.select().from(mangoVarieties).where(eq(mangoVarieties.isAvailable, true));
  }

  async getMangoVariety(id: string): Promise<MangoVariety | undefined> {
    const [mango] = await db.select().from(mangoVarieties).where(eq(mangoVarieties.id, id));
    return mango || undefined;
  }

  async createMangoVariety(mango: InsertMangoVariety): Promise<MangoVariety> {
    const [created] = await db.insert(mangoVarieties).values(mango).returning();
    return created;
  }

  async getOrders(userId: string): Promise<Order[]> {
    return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
  }

  async getAllOrders(filters?: { startDate?: Date; endDate?: Date; status?: string }): Promise<Order[]> {
    let query = db.select().from(orders);
    
    if (filters?.status) {
      query = query.where(eq(orders.status, filters.status)) as any;
    }
    if (filters?.startDate) {
      query = query.where(gte(orders.createdAt, filters.startDate)) as any;
    }
    if (filters?.endDate) {
      query = query.where(lte(orders.createdAt, filters.endDate)) as any;
    }
    
    return query.orderBy(desc(orders.createdAt));
  }

  async getOrder(id: string): Promise<Order | undefined> {
    const [order] = await db.select().from(orders).where(eq(orders.id, id));
    return order || undefined;
  }

  async createOrder(order: InsertOrder): Promise<Order> {
    const [created] = await db.insert(orders).values(order).returning();
    return created;
  }

  async updateOrderStatus(id: string, status: string): Promise<Order | undefined> {
    const [updated] = await db.update(orders).set({ status, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return updated || undefined;
  }

  async updateOrderPayment(id: string, razorpayOrderId: string, razorpayPaymentId: string): Promise<Order | undefined> {
    const [updated] = await db.update(orders).set({ razorpayOrderId, razorpayPaymentId, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return updated || undefined;
  }

  async updateOrderPaymentStatus(id: string, paymentStatus: string): Promise<Order | undefined> {
    const [updated] = await db.update(orders).set({ paymentStatus, updatedAt: new Date() }).where(eq(orders.id, id)).returning();
    return updated || undefined;
  }

  async cancelOrder(id: string, reason: string): Promise<Order | undefined> {
    const [updated] = await db.update(orders).set({ 
      status: "cancelled", 
      cancelledReason: reason, 
      cancelledAt: new Date(),
      updatedAt: new Date() 
    }).where(eq(orders.id, id)).returning();
    return updated || undefined;
  }

  async assignDeliveryStaff(orderId: string, staffId: string | null): Promise<Order | undefined> {
    const [updated] = await db.update(orders).set({ 
      deliveryAssigneeId: staffId, 
      updatedAt: new Date() 
    }).where(eq(orders.id, orderId)).returning();
    return updated || undefined;
  }

  async getDeliveryStaff(): Promise<User[]> {
    return db.select().from(users).where(eq(users.isDeliveryStaff, true));
  }

  async getDeliveryOrders(staffId: string): Promise<Order[]> {
    return db.select().from(orders)
      .where(and(
        eq(orders.deliveryAssigneeId, staffId),
        eq(orders.status, "out_for_delivery")
      ))
      .orderBy(desc(orders.createdAt));
  }

  async getOrderItems(orderId: string): Promise<OrderItem[]> {
    return db.select().from(orderItems).where(eq(orderItems.orderId, orderId));
  }

  async createOrderItem(item: InsertOrderItem): Promise<OrderItem> {
    const [created] = await db.insert(orderItems).values(item).returning();
    return created;
  }

  async createOtp(phone: string, otp: string, expiresAt: Date): Promise<void> {
    await db.insert(otpVerifications).values({ phone, otp, expiresAt });
  }

  async verifyOtp(phone: string, otp: string): Promise<boolean> {
    const [record] = await db.select().from(otpVerifications)
      .where(and(
        eq(otpVerifications.phone, phone),
        eq(otpVerifications.otp, otp),
        eq(otpVerifications.verified, false),
        gte(otpVerifications.expiresAt, new Date())
      ));
    
    if (record) {
      await db.update(otpVerifications).set({ verified: true }).where(eq(otpVerifications.id, record.id));
      return true;
    }
    return false;
  }

  async getPushTokens(userId: string): Promise<PushToken[]> {
    return db.select().from(pushTokens)
      .where(and(eq(pushTokens.userId, userId), eq(pushTokens.isActive, true)));
  }

  async registerPushToken(tokenData: InsertPushToken): Promise<PushToken> {
    const existing = await db.select().from(pushTokens).where(eq(pushTokens.token, tokenData.token));
    
    if (existing.length > 0) {
      const [updated] = await db.update(pushTokens)
        .set({ userId: tokenData.userId, isActive: true, lastUsedAt: new Date() })
        .where(eq(pushTokens.token, tokenData.token))
        .returning();
      return updated;
    }
    
    const [created] = await db.insert(pushTokens).values(tokenData).returning();
    return created;
  }

  async deactivatePushToken(token: string): Promise<void> {
    await db.update(pushTokens).set({ isActive: false }).where(eq(pushTokens.token, token));
  }

  async updateOrderMangoCount(orderId: string, mangoCountPerKg: number, totalQuantity: number, directTotalMangoCount?: number): Promise<Order | undefined> {
    const totalMangoCount = directTotalMangoCount || (mangoCountPerKg * totalQuantity);
    const [updated] = await db.update(orders).set({ 
      mangoCountPerKg, 
      totalMangoCount,
      updatedAt: new Date() 
    }).where(eq(orders.id, orderId)).returning();
    return updated || undefined;
  }

  async getSeedWallet(userId: string): Promise<SeedWallet | undefined> {
    const [wallet] = await db.select().from(seedWallets).where(eq(seedWallets.userId, userId));
    return wallet || undefined;
  }

  async getOrCreateSeedWallet(userId: string): Promise<SeedWallet> {
    let wallet = await this.getSeedWallet(userId);
    if (!wallet) {
      const [created] = await db.insert(seedWallets).values({ userId }).returning();
      wallet = created;
    }
    return wallet;
  }

  async getSeedWalletTransactions(userId: string): Promise<SeedWalletTransaction[]> {
    return db.select().from(seedWalletTransactions)
      .where(eq(seedWalletTransactions.userId, userId))
      .orderBy(desc(seedWalletTransactions.createdAt));
  }

  async createSeedReturn(orderId: string, userId: string, requestedSeedCount: number, notes?: string): Promise<SeedReturn> {
    const [created] = await db.insert(seedReturns).values({
      orderId,
      userId,
      requestedSeedCount,
      notes,
      status: "requested"
    }).returning();
    return created;
  }

  async getSeedReturn(orderId: string): Promise<SeedReturn | undefined> {
    const [seedReturn] = await db.select().from(seedReturns).where(eq(seedReturns.orderId, orderId));
    return seedReturn || undefined;
  }

  async getSeedReturnById(id: string): Promise<SeedReturn | undefined> {
    const [seedReturn] = await db.select().from(seedReturns).where(eq(seedReturns.id, id));
    return seedReturn || undefined;
  }

  async getAllSeedReturns(status?: string): Promise<SeedReturn[]> {
    if (status) {
      return db.select().from(seedReturns)
        .where(eq(seedReturns.status, status))
        .orderBy(desc(seedReturns.createdAt));
    }
    return db.select().from(seedReturns).orderBy(desc(seedReturns.createdAt));
  }

  async getUserSeedReturns(userId: string): Promise<SeedReturn[]> {
    return db.select().from(seedReturns)
      .where(eq(seedReturns.userId, userId))
      .orderBy(desc(seedReturns.createdAt));
  }

  async updateSeedReturnStatus(id: string, status: string, collectedBy?: string, collectedSeedCount?: number): Promise<SeedReturn | undefined> {
    const updateData: any = { status, updatedAt: new Date() };
    if (status === "collected" && collectedBy) {
      updateData.collectedBy = collectedBy;
      updateData.collectedAt = new Date();
      if (collectedSeedCount !== undefined) {
        updateData.collectedSeedCount = collectedSeedCount;
      }
    }
    if (status === "picked_up") {
      updateData.pickupDate = new Date();
    }
    
    const [updated] = await db.update(seedReturns).set(updateData).where(eq(seedReturns.id, id)).returning();
    return updated || undefined;
  }

  async updateSeedReturnPickupDate(id: string, pickupDate: Date): Promise<SeedReturn | undefined> {
    const [updated] = await db.update(seedReturns).set({ 
      pickupDate, 
      updatedAt: new Date() 
    }).where(eq(seedReturns.id, id)).returning();
    return updated || undefined;
  }

  async creditSeedsToWallet(userId: string, seedCount: number, orderId: string, description: string): Promise<SeedWallet> {
    const wallet = await this.getOrCreateSeedWallet(userId);
    
    const [updatedWallet] = await db.update(seedWallets).set({
      availableSeeds: wallet.availableSeeds + seedCount,
      totalSeedsCollected: wallet.totalSeedsCollected + seedCount,
      updatedAt: new Date()
    }).where(eq(seedWallets.userId, userId)).returning();

    await db.insert(seedWalletTransactions).values({
      userId,
      orderId,
      type: "credit",
      seedCount,
      description,
      status: "completed"
    });

    return updatedWallet;
  }

  async redeemSeeds(userId: string, seedCount: number, orderId: string, amountSaved: string): Promise<SeedWallet | undefined> {
    const wallet = await this.getSeedWallet(userId);
    if (!wallet || wallet.availableSeeds < seedCount) {
      return undefined;
    }

    const [updatedWallet] = await db.update(seedWallets).set({
      availableSeeds: wallet.availableSeeds - seedCount,
      totalSeedsRedeemed: wallet.totalSeedsRedeemed + seedCount,
      totalAmountSaved: sql`${seedWallets.totalAmountSaved} + ${amountSaved}`,
      updatedAt: new Date()
    }).where(eq(seedWallets.userId, userId)).returning();

    await db.insert(seedWalletTransactions).values({
      userId,
      orderId,
      type: "debit",
      seedCount,
      amountSaved,
      description: `Redeemed ${seedCount} seeds for 20% discount on ${seedCount}kg`,
      status: "redeemed"
    });

    await db.update(orders).set({
      seedsUsed: seedCount,
      seedDiscount: amountSaved,
      updatedAt: new Date()
    }).where(eq(orders.id, orderId));

    return updatedWallet;
  }
}

export const storage = new DatabaseStorage();
