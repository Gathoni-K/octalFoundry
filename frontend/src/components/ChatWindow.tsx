import { useState } from 'react'
import { Send, X, MessageCircle } from 'lucide-react'

interface Message {
  id: number
  text: string
  sender: 'user' | 'bot'
}

function ChatWindow() {
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<Message[]>([
    { id: 1, text: "Hey! Need a hand with anything today?", sender: 'bot' }
  ])

  const handleSend = () => {
    if (!input.trim()) return
    const userMessage: Message = { id: messages.length + 1, text: input, sender: 'user' }
    const botReply: Message = { id: messages.length + 2, text: "I'm here to help! This feature is coming soon.", sender: 'bot' }
    setMessages([...messages, userMessage, botReply])
    setInput('')
  }

  return (
    <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-3">
      {isOpen && (
        <div className="w-80 bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden">
          <div className="bg-orange-500 px-4 py-3 flex items-center justify-between">
            <h3 className="text-white font-semibold">Need a Hand?</h3>
            <button onClick={() => setIsOpen(false)} className="text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex flex-col gap-3 p-4 h-72 overflow-y-auto">
            {messages.map((message) => (
              <div key={message.id} className={`flex ${message.sender === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`px-3 py-2 rounded-xl text-sm max-w-[75%] ${
                  message.sender === 'user'
                    ? 'bg-orange-500 text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}>
                  {message.text}
                </div>
              </div>
            ))}
          </div>

          <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-200">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSend()}
              placeholder="Type a message..."
              className="flex-1 text-sm outline-none bg-transparent text-gray-700 placeholder-gray-400"
            />
            <button onClick={handleSend} className="text-orange-500 cursor-pointer hover:opacity-75">
              <Send className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <button
        onClick={() => setIsOpen(!isOpen)}
        className="bg-orange-500 hover:bg-orange-600 text-white p-4 rounded-full shadow-lg cursor-pointer transition"
      >
        <MessageCircle className="w-5 h-5" />
      </button>
    </div>
  )
}

export default ChatWindow 