
export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "الطريقة غير مسموح بها" });
  }

  const { image, prompt } = req.body;
  if (!image || !prompt) {
    return res.status(400).json({ error: "مطلوب إدخال صورة ومطالبة" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: "GEMINI_API_KEY غير موجود في Vercel" });
  }

  try {
    // image ممكن يجي data:image/png;base64,xxxx أو base64 خام
    const base64 = image.includes(",") ? image.split(",")[1] : image;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-image:generateContent?key=${apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{
            parts: [
              { text: prompt },
              { inlineData: { mimeType: "image/png", data: base64 } }
            ]
          }],
        }),
      }
    );

    const data = await response.json();
    if (!response.ok) {
      return res.status(500).json({ error: data.error?.message || "خطأ من Gemini" });
    }

    const parts = data.candidates?.[0]?.content?.parts || [];
    const imgPart = parts.find(p => p.inlineData);
    if (!imgPart) {
      return res.status(500).json({ error: "لم يتم إنشاء صورة" });
    }

    const imageUrl = `data:image/png;base64,${imgPart.inlineData.data}`;
    return res.status(200).json({ imageUrl });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
