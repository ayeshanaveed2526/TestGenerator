require('dotenv').config();
const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname)); // Serve frontend files circularly

// Support exact match or YOUR_ prefix based on what you have in .env
const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || process.env.YOUR_OPENROUTER_API_KEY;
const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions';
const MODEL = 'openai/gpt-3.5-turbo';

app.post('/api/generate-test', async (req, res) => {
    try {
        const { content } = req.body;

        if (!content) {
            return res.status(400).json({ error: 'Content is required to generate a test.' });
        }

        if (!OPENROUTER_API_KEY) {
            return res.status(500).json({ error: 'OpenRouter API Key is securely missing in the backend.' });
        }

        const prompt = `Based on the following content, generate a comprehensive assessment with professional formatting.

REQUIREMENTS:
- Create 10-15 high-quality questions that thoroughly test comprehension
- Include a balanced mix of question types: multiple-choice (with 4 options labeled A-D), true/false, and short-answer questions
- Use clear, concise, and academically appropriate language
- Ensure questions progress from basic recall to higher-order thinking (analysis, synthesis, evaluation)
- Format each question with proper numbering and structure
- For multiple-choice questions, clearly indicate all answer options
- Maintain professional tone throughout

CONTENT:
${content.substring(0, 3000)}

Please generate the assessment now in a clean, professional format.`;

        // Use native fetch (available in Node.js 18+)
        const response = await fetch(OPENROUTER_URL, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: MODEL,
                messages: [
                    { role: 'system', content: 'You are a professional educational assessment specialist with expertise in creating well-structured, academically rigorous test questions. Your assessments are clear, comprehensive, and follow best practices in educational evaluation.' },
                    { role: 'user', content: prompt }
                ],
                temperature: 0.7,
                max_tokens: 2000
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`API error: ${response.status} - ${errorText}`);
        }

        const data = await response.json();
        res.json({ result: data.choices[0].message.content });

    } catch (error) {
        console.error('Error generating test:', error.message);
        res.status(500).json({ error: error.message || 'Server error generating test' });
    }
});

app.listen(PORT, () => {
    console.log(`✅ Backend server running on http://localhost:${PORT}`);
});

module.exports = app;
