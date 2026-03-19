// NutriScan Backend — Node.js + Express
// ----------------------------------------
// Install dependencies:
//   npm install express cors node-fetch dotenv
// Run:
//   node server.js

require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
app.use(cors()); // Allow your frontend to talk to this backend
app.use(express.json());

// ── MAIN ROUTE: AI Nutrition Lookup ──
app.post('/api/nutrition', async (req, res) => {
  const { food } = req.body;

  if (!food) {
    return res.status(400).json({ error: 'No food provided' });
  }

  try {
    // Dynamically import node-fetch (ESM compatible)
    const { default: fetch } = await import('node-fetch');

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': process.env.ANTHROPIC_API_KEY, // 🔒 Hidden from users
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-20250514',
        max_tokens: 1000,
        system: `You are a precise nutrition expert assistant for a calorie tracking app.
When a user describes food (e.g. "200g chicken breast", "1 banana", "pizza slice"), return ONLY a JSON object (no markdown, no explanation) in this exact format:
{
  "food": "display name of the food item with quantity",
  "grams": number,
  "calories": number,
  "protein": number,
  "carbs": number,
  "fats": number,
  "fiber": number,
  "sugar": number,
  "sodium": number,
  "note": "optional short tip about this food"
}
Use accurate USDA-standard nutritional values. If quantity is unspecified, use a standard serving size. Output ONLY JSON, nothing else.`,
        messages: [{ role: 'user', content: food }]
      })
    });

    const data = await response.json();
    const raw = data.content.map(i => i.text || '').join('').replace(/```json|```/g, '').trim();
    const nutrition = JSON.parse(raw);

    res.json(nutrition);
  } catch (err) {
    console.error('Error:', err.message);
    res.status(500).json({ error: 'Failed to fetch nutrition data' });
  }
});

// ── Health check ──
app.get('/', (req, res) => {
  res.send('NutriScan API is running ✅');
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, () => {
  console.log(`NutriScan backend running on http://localhost:${PORT}`);
});
