export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { logData } = req.body;

  try {
    const prompt = "You are a professional commodity futures analyst specialising in COT data for GOLD and SILVER on COMEX. Analyse the weekly COT data. Identify the stage of commercials' positioning cycle, comment on whether a bottom is forming, highlight divergences, and give a concise swing-trade bias. Be direct and technical. Plain text only, no markdown.\n\nHere is the data:\n" + logData;

    // Make the request to Gemini API
    const geminiResponse = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${process.env.GEMINI_API_KEY}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }]
      })
    });

    const data = await geminiResponse.json();

    if (!geminiResponse.ok) {
      return res.status(geminiResponse.status).json({ 
        error: data.error?.message || 'Error connecting to Gemini' 
      });
    }

    // Extract text from Gemini response structure
    const textOutput = data.candidates?.[0]?.content?.parts?.[0]?.text || 'No analysis generated.';

    // Send the safe response back to the frontend
    res.status(200).json({ text: textOutput });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
