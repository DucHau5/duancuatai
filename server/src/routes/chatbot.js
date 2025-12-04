import express from 'express';
import Product from '../models/Product.js';
import fetch from 'node-fetch';

const router = express.Router();

// Google Gemini API configuration
const GEMINI_API_KEY = process.env.GEMINI_API_KEY || 'AIzaSyBHV609z93IRzUHTp9_jgJPZXJbI6GivmE';
// Sử dụng gemini-1.5-flash hoặc gemini-1.5-pro (model mới hơn)
const GEMINI_MODEL = 'gemini-1.5-flash'; // Hoặc 'gemini-1.5-pro' cho chất lượng cao hơn
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// Get product recommendations based on user query
const getProductRecommendations = async (userMessage) => {
  try {
    // Search products based on keywords
    const lowerMessage = userMessage.toLowerCase();
    const searchTerms = [];
    
    // Extract keywords - prioritize specific terms
    let hasSpecificTerm = false;
    
    // Specific shirt types (check first)
    if (lowerMessage.includes('áo thun') || lowerMessage.includes('thun') || lowerMessage.includes('tshirt') || lowerMessage.includes('tee')) {
      searchTerms.push('áo thun');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('áo sơ mi') || lowerMessage.includes('sơ mi') || lowerMessage.includes('collar')) {
      searchTerms.push('áo sơ mi');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('áo polo') || lowerMessage.includes('polo')) {
      searchTerms.push('áo polo');
      hasSpecificTerm = true;
    }
    
    // Specific pants types (check first)
    if (lowerMessage.includes('quần jean') || lowerMessage.includes('jean') || lowerMessage.includes('denim')) {
      searchTerms.push('quần jean');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('quần short') || lowerMessage.includes('short') || lowerMessage.includes('quần đùi')) {
      searchTerms.push('quần short');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('quần kaki') || lowerMessage.includes('kaki')) {
      searchTerms.push('quần kaki');
      hasSpecificTerm = true;
    }
    
    // Specific accessories (check first)
    if (lowerMessage.includes('nón') || lowerMessage.includes('mũ') || lowerMessage.includes('hat') || lowerMessage.includes('cap')) {
      searchTerms.push('nón');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('dép') || lowerMessage.includes('sandals') || lowerMessage.includes('slippers')) {
      searchTerms.push('dép');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('túi') || lowerMessage.includes('bag')) {
      searchTerms.push('túi');
      hasSpecificTerm = true;
    }
    if (lowerMessage.includes('mắt kính') || lowerMessage.includes('glasses') || lowerMessage.includes('sunglasses') || lowerMessage.includes('kinh')) {
      searchTerms.push('mắt kính');
      hasSpecificTerm = true;
    }
    
    // General categories (only if no specific term found)
    if (!hasSpecificTerm) {
      if (lowerMessage.includes('áo') || lowerMessage.includes('shirt') || lowerMessage.includes('top')) {
        searchTerms.push('áo');
      }
      if (lowerMessage.includes('quần') || lowerMessage.includes('pants') || lowerMessage.includes('trousers')) {
        searchTerms.push('quần');
      }
      if (lowerMessage.includes('phụ kiện') || lowerMessage.includes('accessory')) {
        searchTerms.push('phụ kiện');
      }
    }
    
    // Build search query
    let searchQuery = { isActive: true };
    if (searchTerms.length > 0) {
      searchQuery.$or = searchTerms.map(term => ({
        $or: [
          { name: { $regex: term, $options: 'i' } },
          { category: { $regex: term, $options: 'i' } },
          { description: { $regex: term, $options: 'i' } }
        ]
      }));
    }
    
    // Get products
    const products = await Product.find(searchQuery).limit(10).lean();
    
    return products.map(p => ({
      id: p._id.toString(),
      name: p.name,
      price: p.salePrice || p.price,
      image: p.images?.[0] || '',
      category: p.category,
      description: p.description
    }));
  } catch (error) {
    console.error('Error getting product recommendations:', error);
    return [];
  }
};

// Call Google Gemini API
const callGeminiAPI = async (userMessage, products = []) => {
  try {
    // Build context with product information
    let systemPrompt = `Bạn là trợ lý tư vấn bán hàng chuyên nghiệp cho một cửa hàng thời trang online. 
Nhiệm vụ của bạn là tư vấn khách hàng về sản phẩm quần áo, phụ kiện một cách thân thiện và chuyên nghiệp.

Hướng dẫn:
- Trả lời bằng tiếng Việt
- Thân thiện, nhiệt tình nhưng chuyên nghiệp
- Tư vấn sản phẩm phù hợp với nhu cầu khách hàng
- Nếu có sản phẩm gợi ý, hãy đề cập đến chúng một cách tự nhiên
- Giữ câu trả lời ngắn gọn, dễ hiểu (tối đa 200 từ)
- Nếu khách hỏi về size, tư vấn dựa trên cân nặng và chiều cao
- Nếu khách hỏi về giá, cung cấp thông tin giá từ danh sách sản phẩm`;

    if (products.length > 0) {
      systemPrompt += `\n\nDanh sách sản phẩm hiện có:\n`;
      products.forEach((p, index) => {
        systemPrompt += `${index + 1}. ${p.name} - ${p.price.toLocaleString('vi-VN')} VNĐ\n`;
        if (p.description) {
          systemPrompt += `   Mô tả: ${p.description.substring(0, 100)}...\n`;
        }
      });
      systemPrompt += `\nHãy gợi ý các sản phẩm phù hợp từ danh sách trên khi khách hàng hỏi.`;
    }

    const requestBody = {
      contents: [{
        parts: [{
          text: `${systemPrompt}\n\nKhách hàng: ${userMessage}\n\nTrợ lý:`
        }]
      }],
      generationConfig: {
        temperature: 0.7,
        topK: 40,
        topP: 0.95,
        maxOutputTokens: 500,
      }
    };

    const response = await fetch(GEMINI_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody)
    });

    if (!response.ok) {
      const errorText = await response.text();
      let errorData;
      try {
        errorData = JSON.parse(errorText);
      } catch (e) {
        errorData = { error: { message: errorText } };
      }
      
      console.error('❌ Gemini API error:', {
        status: response.status,
        statusText: response.statusText,
        error: errorData.error
      });
      
      // Nếu là lỗi 404 (model không tìm thấy), thử model khác
      if (response.status === 404) {
        console.log('⚠️ Model không tìm thấy, thử model khác...');
        // Có thể thử gemini-1.5-pro hoặc gemini-pro:latest
        throw new Error('Model không được hỗ trợ. Vui lòng kiểm tra lại model name.');
      }
      
      throw new Error(`Gemini API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`);
    }

    const data = await response.json();
    
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      return data.candidates[0].content.parts[0].text;
    }
    
    console.error('❌ Invalid response structure:', JSON.stringify(data, null, 2));
    throw new Error('Invalid response from Gemini API');
  } catch (error) {
    console.error('❌ Error calling Gemini API:', error.message);
    // Fallback response với thông tin sản phẩm nếu có
    if (products.length > 0) {
      let fallbackResponse = 'Dựa trên yêu cầu của bạn, tôi gợi ý các sản phẩm sau:\n\n';
      products.slice(0, 3).forEach((p, idx) => {
        fallbackResponse += `${idx + 1}. ${p.name} - ${p.price.toLocaleString('vi-VN')} VNĐ\n`;
      });
      fallbackResponse += '\nBạn có muốn xem chi tiết sản phẩm nào không?';
      return fallbackResponse;
    }
    return 'Xin lỗi, tôi đang gặp sự cố kỹ thuật. Vui lòng thử lại sau hoặc liên hệ trực tiếp với chúng tôi!';
  }
};

// Main chatbot handler
router.post('/', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({ 
        success: false,
        error: 'Message is required' 
      });
    }

    // Get product recommendations
    const recommendedProducts = await getProductRecommendations(message);
    
    // Try to call Gemini API, but fallback to simple response if it fails
    let aiResponse;
    try {
      aiResponse = await callGeminiAPI(message, recommendedProducts);
    } catch (geminiError) {
      console.error('Gemini API failed, using fallback:', geminiError);
      
      // Simple fallback response based on products found
      if (recommendedProducts.length > 0) {
        const productNames = recommendedProducts.slice(0, 3).map(p => p.name).join(', ');
        aiResponse = `Tôi tìm thấy ${recommendedProducts.length} sản phẩm phù hợp: ${productNames}. Bạn có muốn xem chi tiết sản phẩm nào không?`;
      } else {
        aiResponse = 'Xin lỗi, tôi không tìm thấy sản phẩm nào phù hợp với yêu cầu của bạn. Bạn có thể thử tìm kiếm với từ khóa khác không?';
      }
    }
    
    // Return response with recommended products
    res.json({ 
      success: true,
      response: aiResponse,
      products: recommendedProducts.slice(0, 5) // Limit to 5 products
    });
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      message: error.message 
    });
  }
});

export default router;
