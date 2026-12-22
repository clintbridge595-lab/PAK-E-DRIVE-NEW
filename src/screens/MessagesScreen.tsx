import React, { useState, useRef, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { Headphones, Send, User, MessageCircle } from 'lucide-react';

export const MessagesScreen: React.FC = () => {
  const { chatMessages, sendChatMessage } = useApp();
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const quickPrompts = [
    "Civic RS Turbo Rates?",
    "Fortuner Legender for Murree?",
    "Wedding Audi A6 Decor?",
    "Chauffeur Food & Night Policy?",
    "HiAce 14 Seater to Gorakh?"
  ];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isSending) return;

    setInputText("");
    setIsSending(true);
    try {
      await sendChatMessage(text);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="pb-24 px-3 sm:px-4 max-w-3xl mx-auto flex flex-col h-[calc(100vh-140px)]">
      {/* Header card with Online Status and WhatsApp Link */}
      <div className="bg-white rounded-2xl border border-gray-200 p-3.5 shadow-xs flex items-center justify-between mb-3 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-[#132238] flex items-center justify-center text-white shrink-0">
            <Headphones className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-[#132238]">
                PAK E DRIVE Support Desk
              </h3>
            </div>
            <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              24/7 Live Desk • Rates, Routes &amp; Booking Help
            </p>
          </div>
        </div>

        <a
          href="https://wa.me/923152292493?text=Assalam-o-Alaikum%20PAK%20E%20DRIVE!%20I%20need%20assistance."
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-colors shadow-xs shrink-0"
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp</span>
        </a>
      </div>

      {/* Quick Prompt Chips */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-2 shrink-0">
        {quickPrompts.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => handleSend(prompt)}
            className="shrink-0 text-[11px] font-semibold text-gray-700 bg-white border border-gray-200 px-3 py-1.5 rounded-full hover:bg-gray-100 transition-colors"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Messages Scroll Area */}
      <div className="flex-1 overflow-y-auto space-y-3 p-3 bg-white/70 backdrop-blur-xs rounded-2xl border border-gray-200 shadow-inner">
        {chatMessages.map(msg => {
          const isBot = msg.sender === 'bot';
          return (
            <div
              key={msg.id}
              className={`flex gap-2.5 max-w-[85%] ${
                isBot ? 'mr-auto' : 'ml-auto flex-row-reverse'
              }`}
            >
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 text-xs font-bold ${
                  isBot ? 'bg-[#132238] text-white' : 'bg-emerald-600 text-white'
                }`}
              >
                {isBot ? <Headphones className="w-4 h-4" /> : <User className="w-4 h-4" />}
              </div>

              <div
                className={`p-3 rounded-2xl text-xs sm:text-sm whitespace-pre-wrap leading-relaxed ${
                  isBot
                    ? 'bg-gray-100 text-gray-900 rounded-tl-none border border-gray-200 shadow-2xs'
                    : 'bg-[#132238] text-white rounded-tr-none shadow-2xs'
                }`}
              >
                {msg.text}
                <div
                  className={`text-[9px] mt-1 text-right ${
                    isBot ? 'text-gray-400' : 'text-gray-300'
                  }`}
                >
                  {msg.timestamp}
                </div>
              </div>
            </div>
          );
        })}
        {isSending && (
          <div className="flex gap-2 items-center text-xs text-gray-400 italic">
            <span className="w-2 h-2 rounded-full bg-gray-400 animate-ping" />
            Support desk is preparing your quotation...
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input bar */}
      <div className="pt-2 shrink-0">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2 bg-white border border-gray-200 rounded-2xl p-1.5 shadow-xs"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder="Ask about car rates, routes, bulletproof..."
            className="flex-1 px-3 py-2 text-sm text-gray-900 bg-transparent focus:outline-none placeholder:text-gray-400"
          />
          <button
            type="submit"
            disabled={!inputText.trim() || isSending}
            className="p-2.5 rounded-xl bg-[#132238] text-white disabled:opacity-40 hover:bg-black transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
