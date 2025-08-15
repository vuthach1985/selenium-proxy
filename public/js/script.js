// async function callAPI() {
//     const userInput = document.getElementById('userInput').value;
//     console.log('log:', userInput);
//     const response = await fetch('http://localhost:3002/chat', {
//         method: 'POST',
//         headers: { 'Content-Type': 'application/json' },
//         body: JSON.stringify({ message: userInput })
//     });

//     const data = await response.json();
//     console.log('client nhận từ API:', data);
//     document.getElementById('response').innerText = data.reply;
// }
const urlserver = 'http://localhost:3002/';
// Đảm bảo gắn sự kiện chỉ một lần
const inputChat = document.getElementById('inputChat');
inputChat.addEventListener('keypress', (event) => {
    if (event.key === 'Enter') {
        event.preventDefault(); // Chặn hành vi mặc định
        event.stopPropagation(); // Ngừng lan truyền sự kiện
        //console.log('Enter pressed');
        callAPI_Gemini();
    }
});

//cuộn đến vị trí cuối
function scrollToBottom() {
    let div = document.querySelector(".message-container");
    div.scrollTo({ top: div.scrollHeight, behavior: "smooth" });

}
function addMessage(text, type, loaddingtime = '') {
    // Lấy phần tử cha chứa các tin nhắn, tương ứng với ".message-container"
    const messageContainer = document.querySelector('.message-container');
  
    // Tạo một thẻ <div> mới cho tin nhắn, thêm class "message" và loại tin nhắn (bot/user)
    const messageDiv = document.createElement('div');
    // Thêm class "message" và class type ("bot" hoặc "user") vào messageDiv
    messageDiv.classList.add('message', type);
  
    // Thêm messageDiv vào bên trong messageContainer
    messageContainer.appendChild(messageDiv);
  
    // Cuộn messageContainer xuống dưới cùng để luôn thấy tin nhắn mới nhất
   // messageContainer.scrollTop = messageContainer.scrollHeight;
  
    // Kiểm tra loại tin nhắn: "bot" hoặc "user"
    if (type === 'bot') {
      // Tạo nội dung tin nhắn cho bot, bao gồm icon và nội dung
      messageDiv.innerHTML = `<b class="icon-bot"></b><div class="content-bot">${text}</div>`;
    } else {
      // Tạo nội dung tin nhắn cho người dùng
      messageDiv.innerHTML = `<div class="content-user">${text}</div>`;
    }
  }
// Lấy tất cả các phần tử có class "loadimg"
function removeLoading(classorid='') {
    const elements = document.querySelectorAll(`${classorid}`);
    // Kiểm tra nếu có phần tử nào được tìm thấy
    if (elements.length > 0) {
    // Lặp qua từng phần tử và xóa nó
    elements.forEach(function (element) {
        element.remove();
    });
    }
}

async function callAPI() {
    const userMessage = document.getElementById('inputChat').value;
    if (!userMessage) return;
   // addMessage(userMessage, "user", loaddingtime);
   document.getElementById('inputChat').value = '';
    //console.log('log:', userInput);
    const response = await fetch(urlserver+'chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userInput })
    });

    const data = await response.json(); 
    console.log('client nhận từ API:', data);
   document.getElementById('message-container').innerHTML = data;
}


async function callAPI_Gemini() {
    const userMessage = document.getElementById('inputChat').value;
    if (!userMessage) return;
    addMessage(userMessage, "user");
    removeLoading(".loadimg");
    document.getElementById('inputChat').value = '';
    // chèn thêm hình vào phần tử message cuoi cùng
    document.querySelector('.message:last-of-type')?.insertAdjacentHTML(
        'afterend',
        `<p class="loadimg"><img src="`+urlserver+`images/typing-text.gif" alt="loading"></p>`
      );
    // Cập nhật nút gửi khi đang tải
    const loadbuton = document.querySelector('.loadbuton');
    if (loadbuton) {
        Object.assign(loadbuton.style, { padding: '0px', background: '#fff' });
        loadbuton.innerHTML = '<img src="'+urlserver+'images/loadding.gif" width="44">';
    }
    scrollToBottom();
    //console.log('log:', userInput);
    const response = await fetch('http://localhost:3002/chatGemini', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage })
    });

    const data = await response.json(); 
    console.log('client nhận từ API:', data.reply);
    //document.querySelector('.message-container').innerHTML = data.reply;
    if (loadbuton) {
        Object.assign(loadbuton.style, { padding: '8px', background: '#007bff' });
        loadbuton.innerHTML = '<img class="nonebackground" src="'+urlserver+'images/sent.png" width="27" alt="Gửi"/>';        
    }
    removeLoading('.loadimg');    
    addMessage(data.reply, "bot"); // Hiển thị phản hồi từ bot với hiệu ứng gõ chữ
    // Gọi hàm sau khi thêm tin nhắn mới
    scrollToBottom();
}

async function callAPI_Deep() {
    const userMessage = document.getElementById('inputChat').value;
    if (!userMessage) return;
    addMessage(userMessage, "user");
    removeLoading(".loadimg");
    document.getElementById('inputChat').value = '';
    // chèn thêm hình vào phần tử message cuoi cùng
    document.querySelector('.message:last-of-type')?.insertAdjacentHTML(
        'afterend',
        `<p class="loadimg"><img src="`+urlserver+`images/typing-text.gif" alt="loading"></p>`
      );
    // Cập nhật nút gửi khi đang tải
    const loadbuton = document.querySelector('.loadbuton');
    if (loadbuton) {
        Object.assign(loadbuton.style, { padding: '0px', background: '#fff' });
        loadbuton.innerHTML = '<img src="'+urlserver+'images/loadding.gif" width="44">';
    }
    scrollToBottom();
    //console.log('log:', userInput);
    const response = await fetch('http://localhost:3002/chatDeepS', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage })
    });

    const data = await response.json(); 
    console.log('client nhận từ API:', data.reply);
    //document.querySelector('.message-container').innerHTML = data.reply;
    if (loadbuton) {
        Object.assign(loadbuton.style, { padding: '8px', background: '#007bff' });
        loadbuton.innerHTML = '<img class="nonebackground" src="'+urlserver+'images/sent.png" width="27" alt="Gửi"/>';        
    }
    removeLoading('.loadimg');    
    addMessage(data.reply, "bot"); // Hiển thị phản hồi từ bot với hiệu ứng gõ chữ
    // Gọi hàm sau khi thêm tin nhắn mới
    scrollToBottom();
}

if (document.querySelector(".message-container").children.length === 0) {
    addMessage(
        "<p><strong>Xin chào! Tôi là Nina AI.</strong></p>" +
        "<p>Tôi có thể giúp bạn tìm kiếm <strong>Tên bài viết</strong>, <strong>Mail người viết</strong> và <strong>Thời gian hoàn thành bài viết </strong>. Hãy chat cùng tôi nhé!</p>",
        "bot"
    );
}
