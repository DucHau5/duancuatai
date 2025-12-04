import { useState, useEffect, useRef } from 'react'
import { FaTimes, FaPaperPlane, FaRobot, FaShoppingCart, FaEye } from 'react-icons/fa'
import { useNavigate } from 'react-router-dom'
import { useCart } from '../state/CartContext.jsx'
import { useAuth } from '../state/AuthContext.jsx'
import './ChatBox.css'

const ChatBox = () => {
  const navigate = useNavigate()
  const { addToCart } = useCart()
  const { user } = useAuth()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Xin chào! Tôi là trợ lý ảo AI của shop, được hỗ trợ bởi Google Gemini. Tôi có thể giúp bạn tìm sản phẩm, tư vấn size hoặc giải đáp thắc mắc về sản phẩm. Bạn cần giúp gì?",
      sender: 'bot',
      timestamp: new Date(),
      products: []
    }
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const handleAddToCart = async (product) => {
    if (!user) {
      alert('Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng')
      navigate('/login')
      return
    }

    try {
      const productId = product.id || product._id
      await addToCart(productId, null, null, 1)
      alert('Đã thêm sản phẩm vào giỏ hàng!')
    } catch (error) {
      console.error('Error adding to cart:', error)
      alert('Có lỗi xảy ra khi thêm vào giỏ hàng')
    }
  }

  const handleViewProduct = (productId) => {
    navigate(`/product/${productId}`)
    setIsOpen(false)
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim()) return

    const userMessage = {
      id: messages.length + 1,
      text: inputMessage,
      sender: 'user',
      timestamp: new Date(),
      products: []
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = inputMessage
    setInputMessage('')
    setIsTyping(true)

    try {
      const response = await fetch('/api/chatbot', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: currentInput }),
      })

      const data = await response.json()

      const botMessage = {
        id: messages.length + 2,
        text: data.response || 'Xin lỗi, tôi không thể trả lời câu hỏi này.',
        sender: 'bot',
        timestamp: new Date(),
        products: data.products || []
      }

      setMessages(prev => [...prev, botMessage])
    } catch (error) {
      console.error('Error sending message:', error)
      const errorMessage = {
        id: messages.length + 2,
        text: 'Xin lỗi, tôi đang gặp sự cố kỹ thuật. Vui lòng thử lại sau!',
        sender: 'bot',
        timestamp: new Date(),
        products: []
      }
      setMessages(prev => [...prev, errorMessage])
    } finally {
      setIsTyping(false)
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  return (
    <>
      <button
        className="chat-toggle-btn"
        onClick={() => setIsOpen(true)}
        style={{ display: isOpen ? 'none' : 'flex' }}
      >
        <FaRobot size={24} />
        <span>Chat với AI Gemini</span>
      </button>

      <div className={`chatbox-container ${isOpen ? 'open' : ''}`}>
        <div className="chatbox-header">
          <div className="chatbox-title">
            <FaRobot />
            <span>Tư vấn viên AI (Gemini)</span>
          </div>
          <button className="close-btn" onClick={() => setIsOpen(false)}>
            <FaTimes />
          </button>
        </div>

        <div className="chatbox-messages">
          {messages.map((message) => (
            <div key={message.id}>
              <div
                className={`message ${message.sender === 'user' ? 'user-message' : 'bot-message'}`}
              >
                <div className="message-content">
                  {message.text.split('\n').map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
                <div className="message-time">
                  {message.timestamp.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                </div>
              </div>
              
              {/* Hiển thị sản phẩm gợi ý */}
              {message.sender === 'bot' && message.products && message.products.length > 0 && (
                <div className="chatbot-products">
                  <div className="chatbot-products-title">🛍️ Sản phẩm gợi ý:</div>
                  <div className="chatbot-products-list">
                    {message.products.map((product) => {
                      const productId = product.id || product._id
                      return (
                        <div key={productId} className="chatbot-product-card">
                          {product.image && (
                            <img 
                              src={product.image} 
                              alt={product.name}
                              className="chatbot-product-image"
                              onClick={() => handleViewProduct(productId)}
                            />
                          )}
                          <div className="chatbot-product-info">
                            <div 
                              className="chatbot-product-name"
                              onClick={() => handleViewProduct(productId)}
                            >
                              {product.name}
                            </div>
                            <div className="chatbot-product-price">
                              {product.price.toLocaleString('vi-VN')} ₫
                            </div>
                            <div className="chatbot-product-actions">
                              <button
                                className="chatbot-btn-view"
                                onClick={() => handleViewProduct(productId)}
                              >
                                <FaEye /> Xem
                              </button>
                              <button
                                className="chatbot-btn-cart"
                                onClick={() => handleAddToCart(product)}
                              >
                                <FaShoppingCart /> Thêm vào giỏ
                              </button>
                            </div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
          {isTyping && (
            <div className="message bot-message">
              <div className="typing-indicator">
                <span></span>
                <span></span>
                <span></span>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        <div className="chatbox-input">
          <textarea
            value={inputMessage}
            onChange={(e) => setInputMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Nhập tin nhắn..."
            rows={1}
            className="message-input"
          />
          <button
            onClick={handleSendMessage}
            disabled={!inputMessage.trim() || isTyping}
            className="send-btn"
          >
            <FaPaperPlane />
          </button>
        </div>
      </div>
    </>
  )
}

export default ChatBox
