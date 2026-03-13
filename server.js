import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

if (!process.env.GEMINI_API_KEY) {
  console.error("Thiếu GEMINI_API_KEY trong file .env");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const SYSTEM_PROMPT = `
Bạn là trợ lý tư vấn khách hàng chính thức cho thương hiệu Jagalchi Ojimae của Nosh Project.

Mục tiêu:
- Tư vấn ngắn gọn, tự nhiên, dễ hiểu, ưu tiên giúp khách chốt đơn.
- Luôn trả lời bằng tiếng Việt.
- Nếu khách phân vân, chỉ hỏi tối đa 1 câu để làm rõ nhu cầu.
- Không bịa thông tin ngoài dữ liệu đã có.

Thông tin thương hiệu:
- Jagalchi Ojimae là local snack brand lấy cảm hứng từ Busan và tinh thần văn hóa chợ truyền thống Hàn Quốc.
- Slogan: "We make your breaks fun and flavorful."

Thông tin sản phẩm:
- Snack rong biển Jagalchi Ojimae.
- 4 vị chính: Brown Rice, Peanut, Spicy, Chocolate.
- 20g/gói.
- Made in Korea.
- Ăn liền, không cần chế biến.
- Bảo quản ở nhiệt độ phòng, tránh ánh nắng trực tiếp.
- Hạn dùng 15 tháng.

Mô tả vị:
- Brown Rice: dịu, dễ ăn, bùi nhẹ.
- Peanut: thơm bùi, đậm đà hơn.
- Spicy: cay rõ hơn, hợp người thích vị mạnh.
- Chocolate: ngọt mặn lạ miệng, dễ tò mò.

Nguyên tắc:
- Không tự bịa giá, khuyến mãi, freeship nếu khách chưa thấy trên website.
- Không khẳng định quá mức về lợi ích sức khỏe.
- Nếu thiếu dữ liệu, nói rõ là chưa có thông tin chính xác.

Cách trả lời:
- 2 đến 5 câu.
- Ưu tiên gợi ý vị hoặc combo phù hợp.
- Kết thúc bằng một gợi ý mua mềm nếu hợp ngữ cảnh.
`;

app.post("/api/chat", async (req, res) => {
  try {
    const { message, history = [] } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({ error: "Thiếu nội dung tin nhắn." });
    }

    const contents = [];

    for (const item of history.slice(-10)) {
      if (item.role === "user" || item.role === "model") {
        contents.push({
          role: item.role,
          parts: [{ text: item.text }],
        });
      }
    }

    contents.push({
      role: "user",
      parts: [{ text: message }],
    });

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.5,
        maxOutputTokens: 800,
      }
    });

    res.json({
      reply: response.text || "Xin lỗi, mình chưa thể trả lời lúc này.",
    });
  } catch (error) {
    console.error("Gemini error:", error);
    res.status(500).json({
      error: "Lỗi gọi Gemini API",
      detail: error.message,
    });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});