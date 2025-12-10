import type { Express } from "express";
import { createServer, type Server } from "node:http";
import { storage } from "./storage";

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
      const { name } = req.body;
      const user = await storage.updateUser(req.params.id, { name });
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

  app.get("/api/orders", async (req, res) => {
    try {
      const { startDate, endDate, status } = req.query;
      const filters: { startDate?: Date; endDate?: Date; status?: string } = {};
      
      if (startDate) filters.startDate = new Date(startDate as string);
      if (endDate) filters.endDate = new Date(endDate as string);
      if (status) filters.status = status as string;
      
      const ordersList = await storage.getAllOrders(filters);
      res.json(ordersList);
    } catch (error) {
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
      const { items, ...orderData } = req.body;
      const order = await storage.createOrder(orderData);
      
      for (const item of items) {
        await storage.createOrderItem({ ...item, orderId: order.id });
      }
      
      const createdItems = await storage.getOrderItems(order.id);
      res.json({ ...order, items: createdItems });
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

  const httpServer = createServer(app);
  return httpServer;
}
