const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

async function askGemini(prompt) {
  if (!key) return null;
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${key}`, {
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{temperature:0.2,maxOutputTokens:180}})
  });
  if (!response.ok) throw new Error(`Gemini request failed (${response.status})`);
  const data=await response.json();
  return data.candidates?.[0]?.content?.parts?.map(p=>p.text||'').join('').trim() || null;
}

export async function makeCommentary(ball) {
  const facts = `Innings ${ball.innings}, over ${ball.over}.${ball.ball}. Batter ${ball.batter}; bowler ${ball.bowler}; batter runs ${ball.runs}; extras ${ball.extras}; total ${ball.total}; wicket ${ball.wicket}.`;
  try {
    const text=await askGemini(`Write one concise, energetic cricket commentary line using ONLY these facts. Do not infer match situation, player reputation, or statistics. If uncertain, describe only the delivery. Facts: ${facts}`);
    return text || `${ball.batter} scores ${ball.total} run${ball.total===1?'':'s'}${ball.wicket?' — wicket!':''}`;
  } catch {
    return `${ball.batter} scores ${ball.total} run${ball.total===1?'':'s'}${ball.wicket?' — wicket!':''}`;
  }
}

export async function moderateMessage(text) {
  // Conservative baseline moderation. Replace/augment with a dedicated moderation model in production.
  const blocked = /\b(fuck|shit|bitch|bastard|cunt|motherfucker)\b/i;
  if (blocked.test(text)) return false;
  try {
    const verdict=await askGemini(`You are a strict community safety moderator. Reply with exactly ALLOW or BLOCK. Block targeted harassment, threats, slurs, sexual abuse, and hateful content. Allow ordinary sports banter. Message: ${JSON.stringify(text)}`);
    if (verdict) return /^\s*ALLOW\b/i.test(verdict);
  } catch {}
  return true;
}

export async function answerFromFacts(question, facts) {
  if (!facts || !facts.trim()) return "I can't answer that from the match data currently available.";
  if (!key) return deterministicAnswer(question,facts);
  try {
    const answer=await askGemini(`Answer the fan's cricket question using ONLY the supplied database facts. Never calculate or invent missing statistics. If the facts do not contain the answer, say: "I can't answer that from the match data currently available." Keep it concise.\nFACTS:\n${facts}\nQUESTION: ${question}`);
    return answer || "I can't answer that from the match data currently available.";
  } catch { return deterministicAnswer(question,facts); }
}

function deterministicAnswer(q,facts) {
  const s=q.toLowerCase();
  if (s.includes('top scorer')) {
    const m=facts.match(/Top scorer: ([^.]+)/i);
    return m ? `Top scorer: ${m[1]}.` : "I can't answer that from the match data currently available.";
  }
  if (s.includes('score') || s.includes('how many runs')) {
    const m=facts.match(/Score: ([^.]+)/i);
    return m ? `Current score: ${m[1]}.` : "I can't answer that from the match data currently available.";
  }
  return "I can't answer that from the match data currently available.";
}
