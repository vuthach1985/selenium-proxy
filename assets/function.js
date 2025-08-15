const axios = require('axios');
const userPrompt = (userMessage, matchedProducts) => `
  Bạn là một trợ lý tư vấn bán hàng AI thông minh, chuyên nghiệp. Nhiệm vụ của bạn là trả lời câu hỏi:${userMessage} 1 cách chuyên nghiệp nhất, thông minh nhất.
`;


const userPromptText = (userMessage1) => `
Bạn là một AI chuyên phân tích văn bản và trích xuất thông tin.  
   I. Phân tích câu văn để trích xuất thông tin cần thiết
            1. **Email:**  
              - Trích xuất tất cả email trong câu.  
              - Loại bỏ email khỏi câu hiện tại.  

            2. **Time Range:**  
              - Từ câu đã loại bỏ email, trích xuất tất cả thông tin liên quan đến thời gian, bao gồm:  
                - Ngày, tháng, năm ở mọi định dạng: "2/1/2025", "02-01-2025", "2 Jan 2025", "tháng 2 năm 2025".  
                - Từ chỉ thời gian tương đối: "hôm nay", "hôm qua", "ngày mai", "tuần trước", "tháng này", "năm ngoái", "trong 3 ngày qua", "cách đây 2 tháng", v.v.  
              - Sau khi trích xuất, loại bỏ tất cả các thông tin này khỏi câu.  

            3. **Keywords:**  
              - Từ câu còn lại, trích xuất các từ khóa chính xác nhất cho việc tìm kiếm trên Google.  
              - Loại bỏ các từ không mang nhiều ý nghĩa như: "tìm", "người viết", "bài viết", "từ", "đến", "cần", "cho", "về", "là", "với", "hãy", "của", "các", "những", "liên quan", "xem", "tin tức", "thông tin".  
              - Ưu tiên giữ lại danh từ riêng, tên người, địa điểm, lĩnh vực cụ thể, hoặc cụm từ đặc trưng.  
 
    II. Trả về kết quả dưới dạng JSON.
    Câu cần phân tích: "${userMessage1}".            
`;
// Chuyển đổi ngày tháng sang timestamp
function convertToTimestamp(dateText) {
  if (!dateText) return null;

  // Thay '/' bằng '-' để đồng bộ định dạng ngày tháng
  dateText = dateText.replace(/\//g, '-');

  // 1️⃣ Ngày cụ thể: dd/mm/yyyy hoặc yyyy-mm-dd
  if (/\d{4}-\d{2}-\d{2}|\d{1,2}-\d{1,2}-\d{4}/.test(dateText)) {
    return Math.floor(new Date(dateText).getTime() / 1000);
  }

  // 2️⃣ Tháng/năm: mm-yyyy hoặc m-yyyy
  if (/\d{1,2}-\d{4}/.test(dateText)) {
    const [month, year] = dateText.split('-');
    return Math.floor(new Date(year, month - 1, 1).getTime() / 1000);
  }

  // 3️⃣ Các từ khóa chỉ thời gian hiện tại
  const now = new Date();
  const nowMap = {
    'hôm nay': now,
    'nay': now,
    'tháng này': new Date(now.getFullYear(), now.getMonth(), 1),
    'năm nay': new Date(now.getFullYear(), 0, 1),
  };
  for (const key in nowMap) {
    if (dateText.includes(key)) {
      return Math.floor(nowMap[key].getTime() / 1000);
    }
  }

  // 4️⃣ Xử lý "tuần này" và "tuần trước"
  const today = new Date();
  if (dateText.includes('tuần này')) {
    const dayOfWeek = today.getDay() || 7;
    today.setDate(today.getDate() - dayOfWeek + 1);
    return Math.floor(today.getTime() / 1000);
  }
  if (dateText.includes('tuần trước')) {
    const dayOfWeek = today.getDay() || 7;
    today.setDate(today.getDate() - dayOfWeek - 6);
    return Math.floor(today.getTime() / 1000);
  }

  // 5️⃣ Thời gian tương đối: "X ngày/tuần/tháng/năm trước"
  const match = dateText.match(/(\d+)\s*(ngày|tuần|tháng|năm)\s*trước/u);
  if (match) {
    const [_, quantity, unit] = match;
    const unitMap = {
      'ngày': 'Date',
      'tuần': 'Date',
      'tháng': 'Month',
      'năm': 'FullYear'
    };
    if (unitMap[unit]) {
      today[`set${unitMap[unit]}`](today[`get${unitMap[unit]}`]() - (unit === 'tuần' ? parseInt(quantity) * 7 : parseInt(quantity)));
      return Math.floor(today.getTime() / 1000);
    }
  }

  return null;
}

function extractSearchParams(keyword, email, time) {
  // ===== 1. Tách email =====
  const emailMatch = email?.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/);
  email = emailMatch ? emailMatch[0] : null;

  // ===== 2. Tách từ khóa thời gian =====
  let fromTimestamp = null;
  let toTimestamp = null;
  if (time) {
    // Chuẩn hóa chuỗi: thay dấu phẩy hoặc chấm phẩy thành dấu cách
    time = time.replace(/[,;]/g, ' ');

    const timePatterns = [
      'hôm nay', 'hôm qua', 'ngày kia', 'tuần trước', 'tháng trước', 'năm ngoái',
      'nay', 'tuần này', 'tháng này', 'năm này', 'hôm trước', 'mới đây',
      'cách đây \\d+ ngày', 'cách đây \\d+ tuần', 'cách đây \\d+ tháng', 'cách đây \\d+ năm',
      'từ \\d{1,2}\\/\\d{1,2}\\/\\d{4} đến hôm nay',
      'từ \\d{1,2}\\/\\d{1,2}\\/\\d{4} đến \\d{1,2}\\/\\d{1,2}\\/\\d{4}',
      'từ \\d{1,2}\\/\\d{1,2}\\/\\d{4} đến nay',
      '\\d{1,2}\\/\\d{1,2}\\/\\d{4}',
      '\\d{4}-\\d{2}-\\d{2}',
      '\\d{1,2}\\/\\d{4}',
      'từ \\d+ (ngày|tuần|tháng|năm) trước',
      '\\d+ (ngày|tuần|tháng|năm) trước'
    ];

    const timeRegex = new RegExp(timePatterns.join('|'), 'giu');
    const timeMatches = [...time.matchAll(timeRegex)].map(match => match[0]); // Tách tất cả cụm thời gian

    console.log('timeMatches:', timeMatches);

    if (timeMatches.length > 0) {
      fromTimestamp = convertToTimestamp(timeMatches[0]);

      if (timeMatches.length > 1) {
        toTimestamp = convertToTimestamp(timeMatches[1]);
      } 
      // Nếu chỉ có 1 cụm thời gian dạng "x ... trước" hoặc chuỗi không chứa từ "đến"
      else if (/^(từ )?\d+ (ngày|tuần|tháng|năm) trước$/iu.test(timeMatches[0]) || !/đến/u.test(time)) {
        toTimestamp = Math.floor(new Date().getTime() / 1000); // Đến hiện tại
      }
    }
  }

  // ===== 3. Xử lý từ khóa =====
  if (keyword) {
    const stopWords = [
      'tìm', 'có', 'về', 'là', 'những', 'nào', 'liên quan', 'xem',
      'với người viết', 'các bài viết', 'bài viết', 'tin tức', 'người viết'
    ];
    stopWords.forEach(word => {
      keyword = keyword.replace(new RegExp(`\\b${word}\\b`, 'giu'), '').trim();
    });
    keyword = keyword.replace(/\s+/g, ' ').trim();
  } else {
    keyword = null;
  }

  return { keyword, email, fromTimestamp, toTimestamp };
}


// assets/function.js
async function ChatGPT(message = '', API_KEY = '') {
    const response = await axios.post(
        'https://api.openai.com/v1/chat/completions',
        {
         model: 'gpt-4o-mini',  // Chọn mô hình bạn muốn
         messages: [{ role: 'user', content: message }],
         max_tokens: 4000,  // Đảm bảo đủ token để sinh 1500 từ
         temperature: 0.7,  // Độ sáng tạo trung bình
         top_p: 1,
         frequency_penalty: 0,
         presence_penalty: 0,
         stream: false // Nhận phản hồi đầy đủ thay vì từng phần nhỏ
        },
        {
          headers: {
            'Authorization': `Bearer ${API_KEY}`,
            'Content-Type': 'application/json',
          }
        }
      );
      // Trả về kết quả từ ChatGPT
      // res.json(response.data.choices[0].message.content);
      const reply = response.data.choices[0].message.content;
      console.log('API trả lòi:', reply);
      return reply;
  }
  
  async function chatDeepSeek(message = '', API_KEY_DEEP = '') {
    try {
      const response = await axios.post(
        'https://openrouter.ai/api/v1/chat/completions',
        {
          model: 'deepseek-chat',
          messages: [{ role: 'user', content: message }],
          temperature: 0.7
        },
        {
          headers: {
            'Authorization': `Bearer ${API_KEY_DEEP}`,
            'Content-Type': 'application/json'
          }
        }
      );
      console.log(response.data);
    } catch (error) {
      console.error("Error:", error);
      throw error;
    }
    
  }



 // Hàm ChatGemini
 async function ChatGemini(userMessage = '', API_KEY = '', genAI = '', matchedProducts = []) {
  try {
   // const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-pro-exp-03-25" });

    // Cấu hình tham số tối ưu
    const generationConfig = {
      temperature: 0.5,
      top_p: 0.9,
      top_k: 40,
      max_output_tokens: 8192
    };

    // Gọi biến global userPrompt
    const userMessage1 = userMessage.trim().toLowerCase()
    // const query = await ChatGeminiText(userMessage1, API_KEY, genAI);
    // const res = JSON.parse(query);
    // const key = res.keywords.join(' & ');
    // const mail = res.email.join(' & ');
    // const thoigian = res.time_range.join(' & ');
    // const SearchParams = extractSearchParams(key, mail, thoigian);
    // console.log('SearchParams:', SearchParams);

    // Tạo prompt cho model
    const user = userPrompt(userMessage, matchedProducts);

    // Gửi yêu cầu với cấu hình tham số
    const result = await model.generateContent(user, generationConfig);
    const reply = result.response.text();
    console.log('Từ server:', reply);
    return reply;
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
}
async function ChatGeminiText(userMessage = '', API_KEY = '', genAI = '') { 
  try {
    const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });

    // Cấu hình tham số tối ưu
    const generationConfig = {
      temperature: 0.3,
      top_p: 0.9,
      top_k: 20,
      max_output_tokens: 1000
    };
    // Gọi biến global userPrompt
    const userMessage1 = userMessage.trim().toLowerCase();
    const user = userPromptText(userMessage1);

    // Gửi yêu cầu với cấu hình tham số
    const result = await model.generateContent(user, generationConfig);
    const reply = result.response.text();
    console.log('Từ server:', reply);
    const jsonString = reply.trim().replace(/^```json\n|```$/g, '');
    return jsonString;
  } catch (error) {
    console.error("Error:", error);
    throw error;
  }
}



  async function OtherAPI() {
    console.log('Calling OtherAPI...');
  }
  

  // Xuất các hàm để có thể dùng ở file khác với cú pháp require
  module.exports = { ChatGPT, OtherAPI,ChatGemini,chatDeepSeek};