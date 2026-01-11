// import dotenv from "dotenv";
// dotenv.config();

// import express from "express";
// import cors from "cors";
// import path from "path";
// import { fileURLToPath } from "url";
// import { google } from "googleapis";

// const __filename = fileURLToPath(import.meta.url);
// const __dirname = path.dirname(__filename);

// const app = express();
// const PORT = 5000;

// app.use(cors({
//   origin: "*", 
//   methods: ["GET", "POST", "OPTIONS"],
//   allowedHeaders: ["Content-Type"]
// }));
// app.use(express.json({ limit: "1mb" }));

// app.use(express.static(path.join(__dirname, "public")));

// const auth = new google.auth.GoogleAuth({
//   keyFile: path.join(__dirname, "credentials.json"),
//   scopes: ["https://www.googleapis.com/auth/spreadsheets"],
// });

// const sheets = google.sheets({
//   version: "v4",
//   auth,
// });

// app.get("/health", (req, res) => {
//   res.json({ status: "OK" });
// });

// app.get("/", (req, res) => {
//   res.sendFile(path.join(__dirname, "public","driver-form.html"));
// });

// app.post("/submit", async (req, res) => {
//   try {
//     console.log("📥 Incoming body:", req.body);
//     console.log("📄 Using SHEET_ID:", process.env.SHEET_ID);

//     const {
//       current_location,
//       from,
//       to,
//       truck_no,
//       station,
//       driver_id,
//       driver_name,
//     } = req.body;

//     if (
//       !current_location ||
//       !from ||
//       !to ||
//       !truck_no ||
//       !station ||
//       !driver_id ||
//       !driver_name
//     ) {
//       return res.status(400).json({ error: "Missing fields" });
//     }
//     const sheetInfo = await sheets.spreadsheets.values.get({
//       spreadsheetId: process.env.SHEET_ID,
//       range: "Sheet1!A:A",
//     });

//     const nextRow = sheetInfo.data.values ? sheetInfo.data.values.length + 1 : 2;
    
//     await sheets.spreadsheets.values.append({
//       spreadsheetId: process.env.SHEET_ID,
//       range: `Sheet1!A${nextRow}:H${nextRow}`,
//       valueInputOption: "USER_ENTERED",
//       requestBody: {
//         values: [[
//           new Date().toISOString(),
//           current_location,
//           from,
//           to,
//           truck_no,
//           station,
//           driver_id,
//           driver_name
//         ]]
//       }
//     });

//     console.log("✅ Data saved to row:", nextRow);
//     res.json({ success: true, row: nextRow });
//   } catch (err) {
//     console.error("❌ FULL ERROR:", err);
//     res.status(500).json({
//       error: err.message,
//       details: err.response?.data || err.errors || null,
//     });
//   }
// });
// app.listen(PORT, () => {
//   console.log(`🚀 Backend running on http://localhost:${PORT}`);
// });

import dotenv from "dotenv";
dotenv.config();

import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import { google } from "googleapis";
import QRCode from "qrcode";  // ✅ Add this import

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors({
  origin: "*", 
  methods: ["GET", "POST", "OPTIONS"],
  allowedHeaders: ["Content-Type"]
}));
app.use(express.json({ limit: "1mb" }));

app.use(express.static(path.join(__dirname, "public")));

const auth = new google.auth.GoogleAuth({
  keyFile: path.join(__dirname, "credentials.json"),
  scopes: ["https://www.googleapis.com/auth/spreadsheets"],
});

const sheets = google.sheets({
  version: "v4",
  auth,
});

// ✅ QR CODE ROUTES - ADD THESE
app.get("/api/health", (req, res) => {
  res.json({ 
    status: "OK", 
    service: "Delivery Hub System",
    qrService: "active",
    timestamp: new Date().toISOString()
  });
});

// ✅ Generate simple QR code
app.get("/api/generate-qr", async (req, res) => {
  try {
    const deliveryId = `DLVRY-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    const verificationCode = Math.random().toString(36).substr(2, 6).toUpperCase();
    
    const qrData = {
      type: "delivery_tracking",
      deliveryId: deliveryId,
      verificationCode: verificationCode,
      timestamp: new Date().toISOString(),
      system: "Delivery Hub Allocation System",
      serverUrl: req.protocol + '://' + req.get('host')
    };
    
    // Generate QR code
    const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrData));
    
    res.json({
      success: true,
      qrCode: qrCodeDataUrl,
      deliveryId: deliveryId,
      verificationCode: verificationCode,
      timestamp: qrData.timestamp,
      message: "QR code generated successfully"
    });
    
  } catch (error) {
    console.error('QR Generation Error:', error);
    res.status(500).json({ 
      success: false, 
      error: 'QR generation failed',
      message: error.message 
    });
  }
});

// ✅ Generate QR with delivery details
app.post("/api/generate-delivery-qr", async (req, res) => {
  try {
    console.log("📦 Generating delivery QR with data:", req.body);
    
    const { cargoName, hubName, deliveryLocation, weight, cargoType } = req.body;
    
    const deliveryId = `DLVRY-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`;
    const verificationCode = Math.random().toString(36).substr(2, 6).toUpperCase();
    
    const deliveryData = {
      deliveryId: deliveryId,
      verificationCode: verificationCode,
      cargoName: cargoName || "Unknown Cargo",
      allocatedHub: hubName || "Not allocated",
      deliveryLocation: deliveryLocation || "Unknown location",
      weight: weight || "0",
      cargoType: cargoType || "General",
      timestamp: new Date().toISOString(),
      status: "pending_allocation",
      system: "LogiHub Delivery System"
    };
    
    // Generate QR code with delivery data
    const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(deliveryData));
    
    console.log("✅ QR generated for:", deliveryId);
    
    res.json({
      success: true,
      qrCode: qrCodeDataUrl,
      deliveryData: deliveryData,
      downloadUrl: `/api/download-qr/${deliveryId}`
    });
    
  } catch (error) {
    console.error("❌ QR generation error:", error);
    res.status(500).json({ 
      success: false, 
      error: error.message,
      fallback: "Use frontend fallback QR generation" 
    });
  }
});

// ✅ Download QR code
app.get("/api/download-qr/:deliveryId", async (req, res) => {
  try {
    const { deliveryId } = req.params;
    const qrData = {
      deliveryId: deliveryId,
      timestamp: new Date().toISOString(),
      message: "Downloadable QR for delivery tracking"
    };
    
    const qrCodeDataUrl = await QRCode.toDataURL(JSON.stringify(qrData));
    
    // Convert data URL to buffer
    const base64Data = qrCodeDataUrl.replace(/^data:image\/png;base64,/, "");
    const imgBuffer = Buffer.from(base64Data, 'base64');
    
    res.set({
      'Content-Type': 'image/png',
      'Content-Disposition': `attachment; filename="delivery-${deliveryId}.png"`
    });
    
    res.send(imgBuffer);
    
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ✅ Verify delivery
app.post("/api/verify-delivery", async (req, res) => {
  try {
    const { deliveryId, verificationCode } = req.body;
    
    // Simple verification (in real app, check database)
    const isValid = verificationCode && verificationCode.length === 6;
    
    res.json({
      success: true,
      valid: isValid,
      message: isValid ? "✅ Delivery verified successfully!" : "❌ Invalid verification code",
      deliveryId: deliveryId,
      verifiedAt: new Date().toISOString(),
      verifiedBy: req.ip
    });
    
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ✅ Your existing routes
app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "driver-form.html"));
});

app.get("/agent", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "agent.html"));
});

app.post("/submit", async (req, res) => {
  try {
    console.log("📥 Incoming body:", req.body);
    console.log("📄 Using SHEET_ID:", process.env.SHEET_ID);

    const {
      current_location,
      from,
      to,
      truck_no,
      station,
      driver_id,
      driver_name,
    } = req.body;

    if (
      !current_location ||
      !from ||
      !to ||
      !truck_no ||
      !station ||
      !driver_id ||
      !driver_name
    ) {
      return res.status(400).json({ error: "Missing fields" });
    }
    
    const sheetInfo = await sheets.spreadsheets.values.get({
      spreadsheetId: process.env.SHEET_ID,
      range: "Sheet1!A:A",
    });

    const nextRow = sheetInfo.data.values ? sheetInfo.data.values.length + 1 : 2;
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: process.env.SHEET_ID,
      range: `Sheet1!A${nextRow}:H${nextRow}`,
      valueInputOption: "USER_ENTERED",
      requestBody: {
        values: [[
          new Date().toISOString(),
          current_location,
          from,
          to,
          truck_no,
          station,
          driver_id,
          driver_name
        ]]
      }
    });

    console.log("✅ Data saved to row:", nextRow);
    res.json({ success: true, row: nextRow });
  } catch (err) {
    console.error("❌ FULL ERROR:", err);
    res.status(500).json({
      error: err.message,
      details: err.response?.data || err.errors || null,
    });
  }
});

// ✅ 404 handler
app.use((req, res) => {
  res.status(404).json({
    error: "Route not found",
    availableRoutes: [
      "GET /health",
      "GET /api/health",
      "GET /api/generate-qr",
      "POST /api/generate-delivery-qr",
      "GET /api/download-qr/:id",
      "POST /api/verify-delivery",
      "POST /submit",
      "GET / (driver form)",
      "GET /agent (tracking dashboard)"
    ]
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Backend running on http://localhost:${PORT}`);
  console.log(`📱 Driver Form: http://localhost:${PORT}`);
  console.log(`📊 Agent Dashboard: http://localhost:${PORT}/agent`);
  console.log(`🔗 QR API: http://localhost:${PORT}/api/generate-qr`);
});