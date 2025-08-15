async function loadFormChatToClient() {
    try {
      const response = await fetch('http://localhost:3002/app.html');
      const html = await response.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const content = document.getElementById('form-embed');
  
      // Copy CSS
      doc.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
        document.head.appendChild(link.cloneNode());
      });
  
      // Copy Scripts
      doc.querySelectorAll('script').forEach(script => {
        const newScript = document.createElement('script');
        if (script.src) {
          newScript.src = script.src;
          newScript.async = true;
        } else {
          newScript.textContent = script.textContent;
        }
        document.body.appendChild(newScript);
      });
  
      // Thêm nội dung chính
      content.append(...doc.body.children);
  
    } catch (error) {
      console.error('Lỗi:', error);
    }
  }
  
// Gọi hàm để tải nội dung
loadFormChatToClient();





// async function loadForm() {
//     try {
//       const response = await fetch('http://localhost:3002/app.html');
//       if (!response.ok) throw new Error('Không thể tải form từ Host A');
//       const html = await response.text();
//       document.getElementById('form-embed').innerHTML = html;
//     } catch (error) {
//       console.error('Lỗi:', error);
//       document.getElementById('form-embed').innerText = 'Không thể tải form.';
//     }
//   }
//   // Tự động tải form khi script được nhúng
//   loadForm();