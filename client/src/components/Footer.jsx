import React, { useEffect, useState } from 'react';
import './Footer.css';

const Footer = () => {
  const currentYear = new Date().getFullYear();
  const [showScrollTop, setShowScrollTop] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowScrollTop(window.pageYOffset > 300);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    });
  };

  const handlePhoneCall = () => {
    window.location.href = 'tel:02873066060';
  };

  return (
    <footer className="footer">
      <div className="footer-container">
        <div className="footer-content">
          {/* Left Section */}
          <div className="footer-section footer-brand">
            <div className="footer-logo">
              <h2>AAA</h2>
            </div>
            
            <div className="contact-info">
              <div className="contact-item">
                <span className="icon">📞</span>
                <span>Tổng đài CSKH: 0393495730</span>
              </div>
              <div className="contact-item">
                <span className="icon">✉️</span>
                <span>Email: hvtai003@gmail.com</span>
              </div>
            </div>

            <div className="social-section">
              <h4>ĐỒNG GIÁIỐI VỚI CHÚNG TÔI LỚN NHẤT NĂM</h4>
              <div className="social-icons">
                <a href="https://www.facebook.com/vinh.tai.790" className="social-icon" aria-label="Facebook">
                  <span>f</span>
                </a>
                <a href="https://zalo.me/0393495730" className="social-icon" aria-label="Zalo">
                  <span>Z</span>
                </a>
                <a href="#" className="social-icon" aria-label="Instagram">
                  <span>📷</span>
                </a>
                <a href="#" className="social-icon" aria-label="TikTok">
                  <span>♬</span>
                </a>
              </div>
              
            </div>
          </div>

          {/* Middle-Left Section */}
          <div className="footer-section footer-support">
            <h3>HỖ TRỢ KHÁCH HÀNG</h3>
            <ul className="footer-links">
              <li><a href="#">Chính sách đổi hàng và bảo hành</a></li>
              <li><a href="#">Chính sách Membership</a></li>
              <li><a href="#">Chính sách ưu đãi sinh nhật</a></li>
              <li><a href="#">Chính sách bảo mật</a></li>
              <li><a href="#">Chính sách giao hàng</a></li>
            </ul>
          </div>


          {/* Right Section */}
          <div className="footer-section footer-payment">
            <h3>PHƯƠNG THỨC THANH TOÁN</h3>
            <div className="payment-methods">
              <div className="payment-method">
                <span className="payment-icon">VNPAY</span>
              </div>
              <div className="payment-method">
                <span className="payment-icon">COD</span>
              </div>
            </div>
            
            <div className="certifications">
              <div className="certification">
                <span className="cert-icon">🛡️</span>
                <span>ĐÃ THÔNG BÁO BỘ CÔNG THƯƠNG</span>
              </div>
              <div className="certification">
                <span className="cert-icon">🔒</span>
                <span>DMCA PROTECTED</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="footer-bottom">
          <p>© Bản quyền thuộc về SHOP AAA</p>
        </div>
      </div>

    </footer>
  );
};

export default Footer;
