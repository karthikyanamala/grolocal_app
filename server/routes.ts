import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";
import Razorpay from "razorpay";
import crypto from "crypto";

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || "",
  key_secret: process.env.RAZORPAY_KEY_SECRET || "",
});

function generateOtp(): string {
  return Math.floor(100000 + Math.random() * 900000).toString();
}

export async function registerRoutes(app: Express): Promise<Server> {
  
  app.post("/api/auth/send-otp", async (req, res) => {
    try {
      const { phone } = req.body;
      if (!phone || phone.length !== 10) {
        return res.status(400).json({ error: "Invalid phone number" });
      }
      
      const otp = generateOtp();
      const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
      await storage.createOtp(phone, otp, expiresAt);
      
      console.log(`OTP for ${phone}: ${otp}`);
      
      res.json({ success: true, message: "OTP sent successfully" });
    } catch (error) {
      console.error("Send OTP error:", error);
      res.status(500).json({ error: "Failed to send OTP" });
    }
  });

  app.post("/api/auth/verify-otp", async (req, res) => {
    try {
      const { phone, otp } = req.body;
      if (!phone || !otp) {
        return res.status(400).json({ error: "Phone and OTP required" });
      }
      
      const isValid = await storage.verifyOtp(phone, otp);
      if (!isValid) {
        return res.status(400).json({ error: "Invalid or expired OTP" });
      }
      
      let user = await storage.getUserByPhone(phone);
      if (!user) {
        user = await storage.createUser({ phone });
      }
      
      res.json({ success: true, user });
    } catch (error) {
      console.error("Verify OTP error:", error);
      res.status(500).json({ error: "Failed to verify OTP" });
    }
  });

  app.get("/api/user/:id", async (req, res) => {
    try {
      const user = await storage.getUser(req.params.id);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to get user" });
    }
  });

  app.put("/api/user/:id", async (req, res) => {
    try {
      const { name, isAdmin } = req.body;
      const updateData: { name?: string; isAdmin?: boolean } = {};
      if (name !== undefined) updateData.name = name;
      if (isAdmin !== undefined) updateData.isAdmin = isAdmin;
      
      const user = await storage.updateUser(req.params.id, updateData);
      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }
      res.json(user);
    } catch (error) {
      res.status(500).json({ error: "Failed to update user" });
    }
  });

  app.get("/api/societies", async (_req, res) => {
    try {
      const societiesList = await storage.getSocieties();
      res.json(societiesList);
    } catch (error) {
      res.status(500).json({ error: "Failed to get societies" });
    }
  });

  app.post("/api/societies", async (req, res) => {
    try {
      const society = await storage.createSociety(req.body);
      res.json(society);
    } catch (error) {
      res.status(500).json({ error: "Failed to create society" });
    }
  });

  app.get("/api/societies/:societyId/buildings", async (req, res) => {
    try {
      const buildingsList = await storage.getBuildingsBySociety(req.params.societyId);
      res.json(buildingsList);
    } catch (error) {
      res.status(500).json({ error: "Failed to get buildings" });
    }
  });

  app.post("/api/buildings", async (req, res) => {
    try {
      const building = await storage.createBuilding(req.body);
      res.json(building);
    } catch (error) {
      res.status(500).json({ error: "Failed to create building" });
    }
  });

  app.get("/api/addresses/:userId", async (req, res) => {
    try {
      const addressesList = await storage.getAddresses(req.params.userId);
      res.json(addressesList);
    } catch (error) {
      res.status(500).json({ error: "Failed to get addresses" });
    }
  });

  app.post("/api/addresses", async (req, res) => {
    try {
      const address = await storage.createAddress(req.body);
      res.json(address);
    } catch (error) {
      res.status(500).json({ error: "Failed to create address" });
    }
  });

  app.put("/api/addresses/:id", async (req, res) => {
    try {
      const address = await storage.updateAddress(req.params.id, req.body);
      if (!address) {
        return res.status(404).json({ error: "Address not found" });
      }
      res.json(address);
    } catch (error) {
      res.status(500).json({ error: "Failed to update address" });
    }
  });

  app.delete("/api/addresses/:id", async (req, res) => {
    try {
      await storage.deleteAddress(req.params.id);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to delete address" });
    }
  });

  app.get("/api/mangoes", async (_req, res) => {
    try {
      const mangoes = await storage.getMangoVarieties();
      res.json(mangoes);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mango varieties" });
    }
  });

  app.get("/api/mangoes/:id", async (req, res) => {
    try {
      const mango = await storage.getMangoVariety(req.params.id);
      if (!mango) {
        return res.status(404).json({ error: "Mango variety not found" });
      }
      res.json(mango);
    } catch (error) {
      res.status(500).json({ error: "Failed to get mango variety" });
    }
  });

  app.post("/api/mangoes", async (req, res) => {
    try {
      const mango = await storage.createMangoVariety(req.body);
      res.json(mango);
    } catch (error) {
      res.status(500).json({ error: "Failed to create mango variety" });
    }
  });

  app.get("/api/orders/user/:userId", async (req, res) => {
    try {
      const ordersList = await storage.getOrders(req.params.userId);
      res.json(ordersList);
    } catch (error) {
      res.status(500).json({ error: "Failed to get orders" });
    }
  });

  app.get("/api/orders/analytics", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const start = startDate ? new Date(startDate as string) : new Date(new Date().setHours(0, 0, 0, 0));
      const end = endDate ? new Date(endDate as string) : new Date(new Date().setHours(23, 59, 59, 999));
      
      const ordersList = await storage.getAllOrders({ startDate: start, endDate: end });
      
      const analytics = {
        totalOrders: ordersList.length,
        totalRevenue: ordersList.reduce((sum, o) => sum + parseFloat(o.totalAmount || "0"), 0).toFixed(2),
        byPaymentMethod: {
          cod: ordersList.filter(o => o.paymentMethod === "cod").length,
          razorpay: ordersList.filter(o => o.paymentMethod === "razorpay").length,
        },
        byStatus: {
          pending: ordersList.filter(o => o.status === "pending" || o.status === "payment_pending").length,
          confirmed: ordersList.filter(o => o.status === "confirmed").length,
          processing: ordersList.filter(o => o.status === "processing").length,
          out_for_delivery: ordersList.filter(o => o.status === "out_for_delivery").length,
          delivered: ordersList.filter(o => o.status === "delivered").length,
          cancelled: ordersList.filter(o => o.status === "cancelled" || o.status === "payment_failed").length,
        },
        byPaymentStatus: {
          pending: ordersList.filter(o => o.paymentStatus === "pending").length,
          paid: ordersList.filter(o => o.paymentStatus === "paid").length,
          failed: ordersList.filter(o => o.paymentStatus === "failed").length,
        },
        dateRange: { start: start.toISOString(), end: end.toISOString() },
      };
      
      res.json(analytics);
    } catch (error) {
      console.error("Failed to get order analytics:", error);
      res.status(500).json({ error: "Failed to get order analytics" });
    }
  });

  app.get("/api/orders/by-society", async (req, res) => {
    try {
      const { startDate, endDate } = req.query;
      const start = startDate ? new Date(startDate as string) : new Date(new Date().setHours(0, 0, 0, 0));
      const end = endDate ? new Date(endDate as string) : new Date(new Date().setHours(23, 59, 59, 999));
      
      const ordersList = await storage.getAllOrders({ startDate: start, endDate: end });
      
      const societyMap = new Map<string, { name: string; area: string; orderCount: number; totalRevenue: number; codCount: number; razorpayCount: number }>();
      
      for (const order of ordersList) {
        const address = await storage.getAddress(order.addressId);
        if (address) {
          const society = await storage.getSociety(address.societyId);
          if (society) {
            const existing = societyMap.get(society.id) || {
              name: society.name,
              area: society.area,
              orderCount: 0,
              totalRevenue: 0,
              codCount: 0,
              razorpayCount: 0,
            };
            existing.orderCount++;
            existing.totalRevenue += parseFloat(order.totalAmount || "0");
            if (order.paymentMethod === "cod") existing.codCount++;
            if (order.paymentMethod === "razorpay") existing.razorpayCount++;
            societyMap.set(society.id, existing);
          }
        }
      }
      
      const bySociety = Array.from(societyMap.entries()).map(([id, data]) => ({
        societyId: id,
        ...data,
        totalRevenue: data.totalRevenue.toFixed(2),
      })).sort((a, b) => b.orderCount - a.orderCount);
      
      res.json({ bySociety, dateRange: { start: start.toISOString(), end: end.toISOString() } });
    } catch (error) {
      console.error("Failed to get orders by society:", error);
      res.status(500).json({ error: "Failed to get orders by society" });
    }
  });

  app.get("/api/orders", async (req, res) => {
    try {
      const { startDate, endDate, status } = req.query;
      const filters: { startDate?: Date; endDate?: Date; status?: string } = {};
      
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      if (status) filters.status = status as string;
      
      const ordersList = await storage.getAllOrders(filters);
      
      const ordersWithDetails = await Promise.all(
        ordersList.map(async (order) => {
          const user = await storage.getUser(order.userId);
          const address = await storage.getAddress(order.addressId);
          const society = address ? await storage.getSociety(address.societyId) : null;
          const items = await storage.getOrderItems(order.id);
          
          const itemsWithMango = await Promise.all(
            items.map(async (item) => {
              const mango = await storage.getMangoVariety(item.mangoVarietyId);
              return { ...item, mangoVariety: mango };
            })
          );
          
          return {
            ...order,
            user: user ? { name: user.name, phone: user.phone } : null,
            address: address ? { ...address, society } : null,
            items: itemsWithMango,
          };
        })
      );
      
      res.json(ordersWithDetails);
    } catch (error) {
      console.error("Failed to get orders:", error);
      res.status(500).json({ error: "Failed to get orders" });
    }
  });

  app.get("/api/orders/:id", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      const items = await storage.getOrderItems(order.id);
      res.json({ ...order, items });
    } catch (error) {
      res.status(500).json({ error: "Failed to get order" });
    }
  });

  app.post("/api/orders", async (req, res) => {
    try {
      const { items, paymentMethod = "cod", seedsRedeemed = 0, seedDiscount = "0", ...orderData } = req.body;
      
      const totalKg = items.reduce((sum: number, item: any) => sum + (item.quantity || 0), 0);
      const subtotal = items.reduce((sum: number, item: any) => sum + (item.quantity * parseFloat(item.pricePerKg || 0)), 0);
      
      let validatedSeedsRedeemed = Math.max(0, Math.floor(seedsRedeemed));
      let validatedSeedDiscount = 0;
      
      if (validatedSeedsRedeemed > 0 && orderData.userId) {
        const wallet = await storage.getSeedWallet(orderData.userId);
        const availableSeeds = wallet?.availableSeeds || 0;
        const maxRedeemable = Math.min(availableSeeds, totalKg);
        validatedSeedsRedeemed = Math.min(validatedSeedsRedeemed, maxRedeemable);
        
        const avgPricePerKg = totalKg > 0 ? subtotal / totalKg : 0;
        const maxDiscount = subtotal * 0.20;
        validatedSeedDiscount = Math.min(validatedSeedsRedeemed * avgPricePerKg * 0.20, maxDiscount);
      }
      
      const order = await storage.createOrder({
        ...orderData,
        paymentMethod,
        paymentStatus: "pending",
        status: paymentMethod === "razorpay" ? "payment_pending" : "pending",
      });
      
      for (const item of items) {
        await storage.createOrderItem({ ...item, orderId: order.id });
      }
      
      if (validatedSeedsRedeemed > 0 && orderData.userId) {
        try {
          await storage.redeemSeeds(
            orderData.userId,
            validatedSeedsRedeemed,
            order.id,
            validatedSeedDiscount.toFixed(2)
          );
        } catch (redeemError) {
          console.error("Seed redemption error:", redeemError);
        }
      }
      
      const createdItems = await storage.getOrderItems(order.id);
      res.json({ 
        ...order, 
        items: createdItems,
        seedsRedeemed: validatedSeedsRedeemed,
        seedDiscount: validatedSeedDiscount.toFixed(2),
      });
    } catch (error) {
      console.error("Create order error:", error);
      res.status(500).json({ error: "Failed to create order" });
    }
  });

  app.put("/api/orders/:id/status", async (req, res) => {
    try {
      const { status } = req.body;
      const order = await storage.updateOrderStatus(req.params.id, status);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      const { sendOrderStatusNotification } = await import("./notifications");
      sendOrderStatusNotification(order.userId, order.id, status).catch(console.error);
      
      res.json(order);
    } catch (error) {
      res.status(500).json({ error: "Failed to update order status" });
    }
  });

  app.put("/api/orders/:id/payment", async (req, res) => {
    try {
      const { razorpayOrderId, razorpayPaymentId } = req.body;
      const order = await storage.updateOrderPayment(req.params.id, razorpayOrderId, razorpayPaymentId);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      res.status(500).json({ error: "Failed to update payment" });
    }
  });

  app.post("/api/razorpay/create-order", async (req, res) => {
    try {
      const { amount, orderId } = req.body;
      if (!amount || amount <= 0) {
        return res.status(400).json({ error: "Invalid amount" });
      }

      const options = {
        amount: Math.round(amount * 100),
        currency: "INR",
        receipt: orderId || `receipt_${Date.now()}`,
        notes: {
          orderId: orderId || "",
        },
      };

      const razorpayOrder = await razorpay.orders.create(options);
      res.json({
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      });
    } catch (error) {
      console.error("Razorpay order creation error:", error);
      res.status(500).json({ error: "Failed to create Razorpay order" });
    }
  });

  app.post("/api/razorpay/verify-payment", async (req, res) => {
    try {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

      const body = razorpay_order_id + "|" + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET || "")
        .update(body.toString())
        .digest("hex");

      const isAuthentic = expectedSignature === razorpay_signature;

      if (isAuthentic) {
        if (orderId) {
          await storage.updateOrderPayment(orderId, razorpay_order_id, razorpay_payment_id);
          await storage.updateOrderPaymentStatus(orderId, "paid");
          await storage.updateOrderStatus(orderId, "confirmed");
          
          const order = await storage.getOrder(orderId);
          if (order) {
            const { sendOrderStatusNotification } = await import("./notifications");
            sendOrderStatusNotification(order.userId, orderId, "confirmed").catch(console.error);
          }
        }
        res.json({ success: true, message: "Payment verified successfully" });
      } else {
        if (orderId) {
          await storage.updateOrderPaymentStatus(orderId, "failed");
          await storage.updateOrderStatus(orderId, "payment_failed");
        }
        res.status(400).json({ success: false, error: "Payment verification failed" });
      }
    } catch (error) {
      console.error("Payment verification error:", error);
      res.status(500).json({ error: "Failed to verify payment" });
    }
  });
  
  app.put("/api/orders/:id/cancel", async (req, res) => {
    try {
      const { reason } = req.body;
      if (!reason) {
        return res.status(400).json({ error: "Cancellation reason is required" });
      }
      
      const order = await storage.cancelOrder(req.params.id, reason);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      const { sendOrderCancelledNotification } = await import("./notifications");
      sendOrderCancelledNotification(order.userId, order.id, reason).catch(console.error);
      
      res.json(order);
    } catch (error) {
      console.error("Cancel order error:", error);
      res.status(500).json({ error: "Failed to cancel order" });
    }
  });

  app.get("/api/orders/:id/status", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json({ 
        status: order.status, 
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod 
      });
    } catch (error) {
      res.status(500).json({ error: "Failed to get order status" });
    }
  });

  app.get("/api/razorpay/key", (_req, res) => {
    res.json({ keyId: process.env.RAZORPAY_KEY_ID });
  });

  app.post("/api/orders/:id/retry-payment", async (req, res) => {
    try {
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      if (order.paymentMethod !== "razorpay") {
        return res.status(400).json({ error: "Order is not a Razorpay order" });
      }
      
      if (order.paymentStatus === "paid") {
        return res.status(400).json({ error: "Order already paid" });
      }
      
      const options = {
        amount: Math.round(parseFloat(order.totalAmount) * 100),
        currency: "INR",
        receipt: order.id,
        notes: {
          orderId: order.id,
        },
      };

      const razorpayOrder = await razorpay.orders.create(options);
      
      await storage.updateOrderStatus(order.id, "payment_pending");
      
      res.json({
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
        orderId: order.id,
      });
    } catch (error) {
      console.error("Retry payment error:", error);
      res.status(500).json({ error: "Failed to create retry payment" });
    }
  });

  app.get("/api/delivery-staff", async (_req, res) => {
    try {
      const staff = await storage.getDeliveryStaff();
      res.json(staff);
    } catch (error) {
      res.status(500).json({ error: "Failed to get delivery staff" });
    }
  });

  app.put("/api/orders/:id/assign", async (req, res) => {
    try {
      const { deliveryAssigneeId } = req.body;
      const order = await storage.assignDeliveryStaff(req.params.id, deliveryAssigneeId);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      res.json(order);
    } catch (error) {
      console.error("Assign delivery error:", error);
      res.status(500).json({ error: "Failed to assign delivery staff" });
    }
  });

  app.get("/api/delivery/orders/:staffId", async (req, res) => {
    try {
      const orders = await storage.getDeliveryOrders(req.params.staffId);
      res.json(orders);
    } catch (error) {
      res.status(500).json({ error: "Failed to get delivery orders" });
    }
  });

  app.put("/api/orders/:id/deliver", async (req, res) => {
    try {
      const order = await storage.updateOrderStatus(req.params.id, "delivered");
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      const { sendOrderStatusNotification } = await import("./notifications");
      sendOrderStatusNotification(order.userId, order.id, "delivered").catch(console.error);
      
      if (order.paymentMethod === "cod") {
        await storage.updateOrderPaymentStatus(order.id, "paid");
      }
      
      res.json(order);
    } catch (error) {
      console.error("Deliver order error:", error);
      res.status(500).json({ error: "Failed to mark order as delivered" });
    }
  });

  app.get("/razorpay-checkout", (req, res) => {
    const { orderId, amount, keyId, appOrderId, phone, name } = req.query;
    
    const html = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>GroLocal Payment</title>
  <script src="https://checkout.razorpay.com/v1/checkout.js"></script>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      background: linear-gradient(135deg, #FFB800 0%, #FF8C42 100%);
      min-height: 100vh;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .container {
      background: white;
      border-radius: 16px;
      padding: 32px;
      max-width: 400px;
      width: 100%;
      box-shadow: 0 10px 40px rgba(0,0,0,0.15);
      text-align: center;
    }
    .logo { font-size: 28px; font-weight: 700; color: #FF8C42; margin-bottom: 8px; }
    .subtitle { color: #666; font-size: 14px; margin-bottom: 24px; }
    .amount { font-size: 36px; font-weight: 700; color: #333; margin-bottom: 8px; }
    .amount-label { color: #888; font-size: 12px; margin-bottom: 24px; }
    .pay-btn {
      width: 100%;
      padding: 16px;
      background: #FF8C42;
      color: white;
      border: none;
      border-radius: 8px;
      font-size: 16px;
      font-weight: 600;
      cursor: pointer;
      transition: background 0.2s;
    }
    .pay-btn:hover { background: #e67a35; }
    .pay-btn:disabled { background: #ccc; cursor: not-allowed; }
    .status { margin-top: 16px; font-size: 14px; }
    .success { color: #4CAF50; }
    .error { color: #f44336; }
    .spinner {
      border: 3px solid #f3f3f3;
      border-top: 3px solid #FF8C42;
      border-radius: 50%;
      width: 24px;
      height: 24px;
      animation: spin 1s linear infinite;
      display: inline-block;
      margin-right: 8px;
    }
    @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
  </style>
</head>
<body>
  <div class="container">
    <div class="logo">GroLocal</div>
    <div class="subtitle">Premium Mangoes - Direct from Farmers</div>
    <div class="amount">Rs. ${(Number(amount) / 100).toFixed(2)}</div>
    <div class="amount-label">Total Amount</div>
    <button class="pay-btn" id="payBtn" onclick="openRazorpay()">
      Pay Securely
    </button>
    <div class="status" id="status"></div>
  </div>

  <script>
    const options = {
      key: "${keyId}",
      amount: "${amount}",
      currency: "INR",
      name: "GroLocal",
      description: "Premium Mangoes Order",
      order_id: "${orderId}",
      handler: async function(response) {
        document.getElementById('payBtn').disabled = true;
        document.getElementById('status').innerHTML = '<span class="spinner"></span>Verifying payment...';
        
        try {
          const verifyRes = await fetch('/api/razorpay/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderId: "${appOrderId}"
            })
          });
          
          const result = await verifyRes.json();
          if (result.success) {
            document.getElementById('status').innerHTML = '<span class="success">Payment successful! You can close this window.</span>';
          } else {
            document.getElementById('status').innerHTML = '<span class="error">Payment verification failed. Please contact support.</span>';
          }
        } catch (e) {
          document.getElementById('status').innerHTML = '<span class="error">Error verifying payment. Please check your orders.</span>';
        }
      },
      prefill: {
        contact: "${phone || ''}",
        name: "${decodeURIComponent(String(name || ''))}"
      },
      theme: { color: "#FF8C42" },
      modal: {
        ondismiss: function() {
          document.getElementById('status').innerHTML = '<span class="error">Payment cancelled. You can try again.</span>';
        }
      }
    };

    function openRazorpay() {
      const rzp = new Razorpay(options);
      rzp.open();
    }

    // Auto-open Razorpay on page load
    window.onload = function() {
      setTimeout(openRazorpay, 500);
    };
  </script>
</body>
</html>
    `;
    
    res.setHeader("Content-Type", "text/html");
    res.send(html);
  });

  app.post("/api/push-tokens", async (req, res) => {
    try {
      const { userId, token, platform } = req.body;
      if (!userId || !token || !platform) {
        return res.status(400).json({ error: "Missing required fields" });
      }
      
      const pushToken = await storage.registerPushToken({ userId, token, platform });
      res.json(pushToken);
    } catch (error) {
      console.error("Register push token error:", error);
      res.status(500).json({ error: "Failed to register push token" });
    }
  });

  app.delete("/api/push-tokens/:token", async (req, res) => {
    try {
      await storage.deactivatePushToken(req.params.token);
      res.json({ success: true });
    } catch (error) {
      res.status(500).json({ error: "Failed to deactivate push token" });
    }
  });

  app.put("/api/orders/:id/process-mangoes", async (req, res) => {
    try {
      const { totalMangoCount, mangoCountPerKg } = req.body;
      
      const order = await storage.getOrder(req.params.id);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      const items = await storage.getOrderItems(order.id);
      const totalQuantity = items.reduce((sum, item) => sum + item.quantity, 0);
      
      let finalTotalMangoCount = totalMangoCount;
      let finalMangoCountPerKg = mangoCountPerKg;
      
      if (totalMangoCount && !mangoCountPerKg) {
        finalMangoCountPerKg = Math.ceil(totalMangoCount / totalQuantity);
      } else if (mangoCountPerKg && !totalMangoCount) {
        finalTotalMangoCount = mangoCountPerKg * totalQuantity;
      }
      
      if (!finalTotalMangoCount || finalTotalMangoCount < 1) {
        return res.status(400).json({ error: "Invalid seed count" });
      }
      
      const updatedOrder = await storage.updateOrderMangoCount(order.id, finalMangoCountPerKg || 0, totalQuantity, finalTotalMangoCount);
      
      if (order.status === "pending" || order.status === "payment_pending") {
        await storage.updateOrderStatus(order.id, "confirmed");
      }
      
      res.json(updatedOrder);
    } catch (error) {
      console.error("Process mangoes error:", error);
      res.status(500).json({ error: "Failed to process mango count" });
    }
  });

  app.get("/api/seed-wallet/:userId", async (req, res) => {
    try {
      const wallet = await storage.getOrCreateSeedWallet(req.params.userId);
      res.json(wallet);
    } catch (error) {
      res.status(500).json({ error: "Failed to get seed wallet" });
    }
  });

  app.get("/api/seed-wallet/:userId/transactions", async (req, res) => {
    try {
      const transactions = await storage.getSeedWalletTransactions(req.params.userId);
      res.json(transactions);
    } catch (error) {
      res.status(500).json({ error: "Failed to get transactions" });
    }
  });

  app.post("/api/orders/:orderId/seed-return", async (req, res) => {
    try {
      const { userId, seedCount, notes } = req.body;
      
      const order = await storage.getOrder(req.params.orderId);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      if (order.status !== "delivered") {
        return res.status(400).json({ error: "Can only request seed return for delivered orders" });
      }
      
      const existingReturn = await storage.getSeedReturn(req.params.orderId);
      if (existingReturn) {
        return res.status(400).json({ error: "Seed return already requested for this order" });
      }
      
      const maxSeeds = order.totalMangoCount || 0;
      const requestedSeeds = Math.min(seedCount || maxSeeds, maxSeeds);
      
      const seedReturn = await storage.createSeedReturn(req.params.orderId, userId, requestedSeeds, notes);
      res.json(seedReturn);
    } catch (error) {
      console.error("Create seed return error:", error);
      res.status(500).json({ error: "Failed to create seed return request" });
    }
  });

  app.get("/api/orders/:orderId/seed-return", async (req, res) => {
    try {
      const seedReturn = await storage.getSeedReturn(req.params.orderId);
      res.json(seedReturn || null);
    } catch (error) {
      res.status(500).json({ error: "Failed to get seed return" });
    }
  });

  app.get("/api/seed-returns", async (req, res) => {
    try {
      const { status } = req.query;
      const seedReturns = await storage.getAllSeedReturns(status as string | undefined);
      
      const returnsWithDetails = await Promise.all(
        seedReturns.map(async (sr) => {
          const order = await storage.getOrder(sr.orderId);
          const user = order ? await storage.getUser(order.userId) : null;
          const address = order ? await storage.getAddress(order.addressId) : null;
          const society = address ? await storage.getSociety(address.societyId) : null;
          return {
            ...sr,
            order: order ? { ...order, user, address: address ? { ...address, society } : null } : null
          };
        })
      );
      
      res.json(returnsWithDetails);
    } catch (error) {
      res.status(500).json({ error: "Failed to get seed returns" });
    }
  });

  app.get("/api/seed-returns/user/:userId", async (req, res) => {
    try {
      const seedReturns = await storage.getUserSeedReturns(req.params.userId);
      res.json(seedReturns);
    } catch (error) {
      res.status(500).json({ error: "Failed to get user seed returns" });
    }
  });

  app.put("/api/seed-returns/:id/status", async (req, res) => {
    try {
      const { status, collectedBy, collectedSeedCount } = req.body;
      
      const seedReturn = await storage.getSeedReturnById(req.params.id);
      if (!seedReturn) {
        return res.status(404).json({ error: "Seed return not found" });
      }
      
      const updatedReturn = await storage.updateSeedReturnStatus(
        req.params.id, 
        status, 
        collectedBy, 
        collectedSeedCount
      );
      
      if (status === "collected" && updatedReturn) {
        const seedsToCredit = collectedSeedCount || seedReturn.requestedSeedCount;
        await storage.creditSeedsToWallet(
          seedReturn.userId,
          seedsToCredit,
          seedReturn.orderId,
          `Seeds collected from order - ${seedsToCredit} seeds added to wallet`
        );
      }
      
      res.json(updatedReturn);
    } catch (error) {
      console.error("Update seed return status error:", error);
      res.status(500).json({ error: "Failed to update seed return status" });
    }
  });

  app.put("/api/seed-returns/:id/schedule-pickup", async (req, res) => {
    try {
      const { pickupDate } = req.body;
      
      const seedReturn = await storage.getSeedReturnById(req.params.id);
      if (!seedReturn) {
        return res.status(404).json({ error: "Seed return not found" });
      }
      
      const updatedReturn = await storage.updateSeedReturnPickupDate(req.params.id, new Date(pickupDate));
      
      const { sendSeedReturnNotification } = await import("./notifications");
      const pickupDateFormatted = new Date(pickupDate).toLocaleDateString('en-IN', { 
        weekday: 'long', 
        day: 'numeric', 
        month: 'short' 
      });
      sendSeedReturnNotification(
        seedReturn.userId, 
        seedReturn.orderId, 
        `Pickup scheduled for ${pickupDateFormatted}`
      ).catch(console.error);
      
      res.json(updatedReturn);
    } catch (error) {
      console.error("Schedule pickup error:", error);
      res.status(500).json({ error: "Failed to schedule pickup" });
    }
  });

  app.post("/api/seed-wallet/:userId/redeem", async (req, res) => {
    try {
      const { seedCount, orderId, amountSaved } = req.body;
      
      if (!seedCount || seedCount < 1) {
        return res.status(400).json({ error: "Invalid seed count" });
      }
      
      const wallet = await storage.getSeedWallet(req.params.userId);
      if (!wallet || wallet.availableSeeds < seedCount) {
        return res.status(400).json({ error: "Insufficient seeds in wallet" });
      }
      
      const order = await storage.getOrder(orderId);
      if (!order) {
        return res.status(404).json({ error: "Order not found" });
      }
      
      const items = await storage.getOrderItems(orderId);
      const totalKg = items.reduce((sum, item) => sum + item.quantity, 0);
      
      if (seedCount > totalKg) {
        return res.status(400).json({ error: `Can only use ${totalKg} seeds for ${totalKg}kg order` });
      }
      
      const updatedWallet = await storage.redeemSeeds(
        req.params.userId,
        seedCount,
        orderId,
        amountSaved
      );
      
      res.json(updatedWallet);
    } catch (error) {
      console.error("Redeem seeds error:", error);
      res.status(500).json({ error: "Failed to redeem seeds" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
