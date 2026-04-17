export default async function handler(req, res) {
  // Only allow POST requests
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { logData } = req.body;

  try {
    const prompt = "You are a professional commodity futures analyst specialising in COT data for GOLD and SILVER on COMEX. Analyse the weekly COT data. Identify the stage of commercials' positioning cycle, comment on whether a bottom is forming, highlight divergences, and give a concise swing-trade bias. Be direct and technical. Plain text only, no markdown.";

    // Make the request to Anthropic from the secure server environment
    const anthropicResponse = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'anthropic-version': '2023-06-01',
        // The API Key is pulled securely from Vercel's Environment Variables
        'x-api-key': process.env.ANTHROPIC_API_KEY
      },
      body: JSON.stringify({
        model: 'claude-3-5-sonnet-20240620',
        max_tokens: 1000,
        system: prompt,
        messages: [{ role: 'user', content: logData }]
      })
    });

    const data = await anthropicResponse.json();

    if (!anthropicResponse.ok) {
      return res.status(anthropicResponse.status).json({ 
        error: data.error?.message || 'Error connecting to Anthropic' 
      });
    }

    // Send the safe response back to the frontend
    res.status(200).json(data);
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
}
