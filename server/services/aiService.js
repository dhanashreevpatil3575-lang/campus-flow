const SYSTEM_INSTRUCTION = `You are CampusFlow AI, an intelligent administrative assistant for CampusFlow Smart Campus Administration.
Your job is to assist students, teachers, and campus administrators with clear, polite, and helpful information regarding:
1. Document request procedures (Bonafide Certificates, No Objection Certificates, Transcripts, Character Certificates, Transfer Certificates).
2. Campus approval workflows (Student submission -> Teacher/Officer Review -> Administration approval).
3. Status explanations (Pending, Approved, Changes Requested, Rejected).
4. General campus FAQs and guidelines.

Always be concise, professional, accurate, and encouraging. If asked about user data or specific confidential admin credentials, remind the user to check their CampusFlow portal dashboard or contact the administrative office.`;

/**
 * Generate AI response using Google Gemini API or fallback
 */
const generateResponse = async (userPrompt, chatHistory = []) => {
  const apiKey = process.env.GEMINI_API_KEY;

  if (apiKey && apiKey !== 'your_google_gemini_api_key_here') {
    try {
      const contents = [
        {
          role: 'user',
          parts: [{ text: `[System Instructions: ${SYSTEM_INSTRUCTION}]\n\nUser Question: ${userPrompt}` }]
        }
      ];

      // Format previous history if provided
      if (chatHistory && chatHistory.length > 0) {
        const formattedHistory = chatHistory.map(msg => ({
          role: msg.sender === 'user' ? 'user' : 'model',
          parts: [{ text: msg.content }]
        }));
        
        contents.unshift(...formattedHistory);
      }

      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents })
      });

      if (response.ok) {
        const data = await response.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
        if (text) return text;
      } else {
        const errText = await response.text();
        console.warn('Gemini API call returned non-200 status:', response.status, errText);
      }
    } catch (err) {
      console.error('Error invoking Gemini API:', err.message);
    }
  }

  // Smart Context-Aware Fallback Responses if Gemini API key is placeholder or network offline
  const query = userPrompt.toLowerCase();
  
  if (query.includes('noc') || query.includes('no objection')) {
    return 'To request a No Objection Certificate (NOC), click "Submit Document Request" on your Student Portal dashboard, select "No Objection Certificate", specify your purpose and institution, and submit. Your assigned officer will review it promptly.';
  }
  if (query.includes('bonafide')) {
    return 'Bonafide Certificates are usually processed within 1-2 business days after officer review. Make sure to specify the exact purpose (e.g. Higher Studies, Passport Application) when submitting.';
  }
  if (query.includes('transcript')) {
    return 'Academic transcripts require verification from the Academic Office. Once submitted, your teacher or officer will review your academic record before official issue.';
  }
  if (query.includes('status') || query.includes('pending') || query.includes('approved')) {
    return 'You can check your real-time request status on your "My Requests" tab. Statuses include: Pending (under review), Changes Requested (additional document needed), Approved (completed), or Rejected.';
  }
  if (query.includes('hello') || query.includes('hi') || query.includes('hey')) {
    return 'Hello! I am your CampusFlow AI Assistant. How can I help you with your campus document requests or administrative procedures today?';
  }

  return `Thank you for your question. Regarding "${userPrompt}", you can submit document requests directly through your CampusFlow portal. If you require further assistance, please contact the administrative office or check your dashboard status.`;
};

module.exports = { generateResponse };
