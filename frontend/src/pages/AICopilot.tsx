import React, { useEffect, useState } from 'react';
import { Sparkles, Send, Bot, User, Zap, Clock } from 'lucide-react';
import http from '../api/http';
import { useAuth } from '../context/AuthContext';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp?: string;
}

const AICopilot: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [plants, setPlants] = useState<any[]>([]);
  const [selectedPlant, setSelectedPlant] = useState<any>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: 'assistant',
      content:
        'Hi, I am Wiztric Sentinel, your AI operations assistant. I read live plant data and the power_baseline model to explain how your plant is performing. Ask me things like "How is my plant doing now?" or "Explain low power this morning."'
    }
  ]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  useEffect(() => {
    const loadPlants = async () => {
      try {
        const res = await http.get('/api/plants');
        setPlants(res.data);
        if (res.data.length > 0) setSelectedPlant(res.data[0]);
      } catch (e) {
        console.error('Failed to load plants', e);
      }
    };
    if (isAuthenticated) {
      loadPlants();
    }
  }, [isAuthenticated]);

  const sendMessage = async () => {
    if (!input.trim() || !selectedPlant) return;
    const userMessage: ChatMessage = { role: 'user', content: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsSending(true);
    try {
      const historyPayload = messages
        .slice(-6)
        .map(m => ({ role: m.role, content: m.content }));
      const requestId = crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}`;
      const res = await http.post('/api/ai/chat', {
        plant_id: selectedPlant.id,
        message: userMessage.content,
        history: historyPayload,
        request_id: requestId
      });
      const data = res.data;
      const assistantMessage: ChatMessage = {
        role: 'assistant',
        content: data.answer,
        timestamp: data.timestamp
      };
      setMessages(prev => [...prev, assistantMessage]);
    } catch (e) {
      console.error('AI chat failed', e);
      setMessages(prev => [
        ...prev,
        {
          role: 'assistant',
          content: 'I could not reach the analytics service just now. Please ensure the backend is running and try again.'
        }
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!isSending) sendMessage();
    }
  };

  return (
    <div className="p-8">
      <div className="flex justify-between items-center mb-8 bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-2xl bg-indigo-600 flex items-center justify-center text-white">
            <Sparkles size={22} />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900">Wiztric Sentinel</h1>
            <p className="text-slate-500 text-sm">
              Conversational assistant powered by your power_baseline model and live plant data.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Zap size={16} className="text-amber-500" />
            <span className="text-xs font-bold text-slate-600">Model: power_baseline.pkl</span>
          </div>
          <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-1.5">
            <Clock size={16} className="text-slate-400" />
            <span className="text-xs font-bold text-slate-600">Uses latest 5-min datapoint</span>
          </div>
          {plants.length > 0 && (
            <select
              className="bg-white border border-slate-200 rounded-2xl px-4 py-2 text-sm font-bold text-slate-700 shadow-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              value={selectedPlant?.id}
              onChange={(e) => setSelectedPlant(plants.find(p => p.id === parseInt(e.target.value)))}
            >
              {plants.map(p => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200 shadow-sm flex flex-col h-[520px]">
          <div className="flex-1 overflow-y-auto p-6 space-y-4 custom-scrollbar">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                  m.role === 'user'
                    ? 'bg-blue-600 text-white rounded-br-sm'
                    : 'bg-slate-50 text-slate-800 rounded-bl-sm border border-slate-100'
                }`}>
                  <div className="flex items-center gap-2 mb-1 text-xs font-bold uppercase tracking-wider">
                    {m.role === 'user' ? (
                      <>
                        <User size={14} />
                        <span>You</span>
                      </>
                    ) : (
                      <>
                        <Bot size={14} />
                        <span>Copilot</span>
                      </>
                    )}
                  </div>
                  <p>{m.content}</p>
                  {m.timestamp && (
                    <p className="mt-2 text-[10px] opacity-70">
                      Analysed at {new Date(m.timestamp).toLocaleString()}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
          <div className="border-t border-slate-100 p-4 flex items-center gap-3">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask about plant performance, anomalies, or expected power..."
              className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
            <button
              onClick={sendMessage}
              disabled={isSending || !input.trim() || !selectedPlant}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-2xl bg-indigo-600 text-white text-sm font-bold shadow-sm hover:bg-indigo-700 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Send size={16} />
              <span>{isSending ? 'Thinking...' : 'Send'}</span>
            </button>
          </div>
        </div>

        <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider">Suggested questions</h3>
          <div className="space-y-3 text-sm text-slate-600">
            <button
              className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100"
              onClick={() => setInput('How is my plant performing right now?')}
            >
              How is my plant performing right now?
            </button>
            <button
              className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100"
              onClick={() => setInput('Explain why power is low compared to expected.')}
            >
              Explain why power is low compared to expected.
            </button>
            <button
              className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100"
              onClick={() => setInput('Is irradiance or temperature limiting my output?')}
            >
              Is irradiance or temperature limiting my output?
            </button>
            <button
              className="w-full text-left px-3 py-2 rounded-xl bg-slate-50 hover:bg-slate-100"
              onClick={() => setInput('Summarise today’s performance in simple terms.')}
            >
              Summarise today’s performance in simple terms.
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AICopilot;
