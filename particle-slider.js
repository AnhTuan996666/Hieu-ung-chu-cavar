(function() {
  window.requestAnimFrame = (function(){
    return  window.requestAnimationFrame       ||
            window.webkitRequestAnimationFrame ||
            window.mozRequestAnimationFrame    ||
            function(callback){
              window.setTimeout(callback, 1000 / 60);
            };
  })();

  var ParticleSlider = function(options) {
    this.options = Object.assign({
      autoPlay: true,
      autoPlayDelay: 3000,
      particleGap: this.getResponsiveGap(),
      mouseForce: 30,
      color: '#ffffff',
      dotSize: this.getResponsiveDotSize(),
      slideSpeed: 0.02,
      effect: 'fade',
      restless: true,
      showNavDots: true
    }, options || {});

    this.container = document.getElementById('particle-slider');

    this.bgImage = document.createElement('div');
    this.bgImage.className = 'bg-image';
    this.container.appendChild(this.bgImage);

    this.canvas = document.createElement('canvas');
    this.ctx = this.canvas.getContext('2d');
    this.container.appendChild(this.canvas);

    this.particles = [];
    this.mouse = { x: -1000, y: -1000 };
    this.time = 0;

    this.resize();
    window.addEventListener('resize', this.resize.bind(this));
    this.canvas.addEventListener('mousemove', this.onMouseMove.bind(this));
    this.canvas.addEventListener('mouseleave', this.onMouseLeave.bind(this));
    this.canvas.addEventListener('mouseenter', this.onMouseEnter.bind(this));

    this.slides = document.querySelectorAll('.slide');
    this.slideIndex = 0;
    this.isTransitioning = false;
    this.isHovering = false;
    this.currentSlideType = null;
    this.currentImageSrc = null;

    this.createNavigation();
    this.loadSlide();
    
    if (this.options.autoPlay && this.slides.length > 1) {
      this.startAutoPlay();
    }
  };

  ParticleSlider.prototype.resize = function() {
    this.canvas.width = this.container.offsetWidth;
    this.canvas.height = this.container.offsetHeight;
    
    // Reload slide khi resize để điều chỉnh lại particles
    if (this.slides && this.slides.length > 0) {
      this.loadSlide();
    }
  };

  ParticleSlider.prototype.getResponsiveGap = function() {
    var width = this.container ? this.container.offsetWidth : window.innerWidth;
    if (width < 768) return 6;      // Mobile
    if (width < 1024) return 5;     // Tablet
    return 4;                        // Desktop
  };

  ParticleSlider.prototype.getResponsiveDotSize = function() {
    var width = this.container ? this.container.offsetWidth : window.innerWidth;
    if (width < 768) return 1.5;    // Mobile
    if (width < 1024) return 2;     // Tablet
    return 2;                        // Desktop
  };

  ParticleSlider.prototype.createNavigation = function() {
    if (this.slides.length <= 1 || !this.options.showNavDots) return;

    var nav = document.createElement('div');
    nav.className = 'particle-nav';
    
    for (var i = 0; i < this.slides.length; i++) {
      var dot = document.createElement('span');
      dot.className = 'nav-dot';
      dot.dataset.index = i;
      if (i === 0) dot.classList.add('active');
      dot.addEventListener('click', this.onNavClick.bind(this));
      nav.appendChild(dot);
    }
    
    this.container.appendChild(nav);
    this.navDots = nav.querySelectorAll('.nav-dot');
  };

  ParticleSlider.prototype.onNavClick = function(e) {
    var index = parseInt(e.target.dataset.index);
    if (index !== this.slideIndex && !this.isTransitioning) {
      this.goToSlide(index);
    }
  };

  ParticleSlider.prototype.startAutoPlay = function() {
    var _this = this;
    this.autoPlayTimer = setInterval(function() {
      _this.nextSlide();
    }, this.options.autoPlayDelay);
  };

  ParticleSlider.prototype.stopAutoPlay = function() {
    if (this.autoPlayTimer) {
      clearInterval(this.autoPlayTimer);
    }
  };

  ParticleSlider.prototype.nextSlide = function() {
    if (this.isTransitioning) return;
    var nextIndex = (this.slideIndex + 1) % this.slides.length;
    this.goToSlide(nextIndex);
  };

  ParticleSlider.prototype.goToSlide = function(index) {
    if (this.isTransitioning) return;
    
    this.isTransitioning = true;
    this.slideIndex = index;
    
    if (this.navDots) {
      this.navDots.forEach(function(dot, i) {
        dot.classList.toggle('active', i === index);
      });
    }
    
    this.disperseParticles();
    
    var _this = this;
    setTimeout(function() {
      _this.loadSlide();
      setTimeout(function() {
        _this.isTransitioning = false;
      }, 1000);
    }, 500);
  };

  ParticleSlider.prototype.disperseParticles = function() {
    var _this = this;
    this.particles.forEach(function(p) {
      if (_this.options.effect === 'fade') {
        // Fade effect - chỉ mờ dần, không di chuyển
        p.targetOpacity = 0;
      } else {
        // Disperse effect - bay tản ra nhẹ nhàng
        p.tx = p.x + (Math.random() - 0.5) * 50;
        p.ty = p.y + (Math.random() - 0.5) * 50;
        p.vx *= 0.3;
        p.vy *= 0.3;
        p.targetOpacity = 0;
      }
    });
  };

  ParticleSlider.prototype.onMouseMove = function(e) {
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
  };

  ParticleSlider.prototype.onMouseEnter = function() {
    // Không làm gì khi hover
  };

  ParticleSlider.prototype.onMouseLeave = function() {
    this.mouse.x = -1000;
    this.mouse.y = -1000;
  };

  ParticleSlider.prototype.loadSlide = function() {
    var _this = this;
    var slide = this.slides[this.slideIndex];
    var text = slide.dataset.text;
    var src = slide.dataset.src;

    if (text) {
      // Nếu có text thì vẽ particles từ text
      this.currentSlideType = 'text';
      this.bgImage.style.backgroundImage = 'none';
      this.createParticlesFromText(text);
      if (!this.animating) {
        this.animate();
      }
    } else if (src) {
      // Nếu có ảnh thì chuyển thành particles màu
      this.currentSlideType = 'image';
      this.currentImageSrc = src;
      this.bgImage.style.backgroundImage = 'none';
      
      // Load ảnh và tạo particles
      var img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = function() {
        _this.createParticlesFromImage(img);
        if (!_this.animating) {
          _this.animate();
        }
      };
      img.src = src;
    }
  };

  ParticleSlider.prototype.createParticlesFromImage = function(img) {
    var tempCanvas = document.createElement("canvas");
    var tctx = tempCanvas.getContext("2d");

    // Tự động điều chỉnh theo kích thước canvas
    var maxWidth = this.canvas.width * 0.8;
    var maxHeight = this.canvas.height * 0.8;
    var scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
    var imgWidth = img.width * scale;
    var imgHeight = img.height * scale;

    tempCanvas.width = this.canvas.width;
    tempCanvas.height = this.canvas.height;

    var offsetX = (tempCanvas.width - imgWidth) / 2;
    var offsetY = (tempCanvas.height - imgHeight) / 2;
    
    tctx.drawImage(img, offsetX, offsetY, imgWidth, imgHeight);
    var data = tctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;

    this.particles = [];
    var gap = this.options.particleGap;

    for (var y = 0; y < tempCanvas.height; y += gap) {
      for (var x = 0; x < tempCanvas.width; x += gap) {

        var index = (y * tempCanvas.width + x) * 4;
        var r = data[index];
        var g = data[index + 1];
        var b = data[index + 2];
        var alpha = data[index + 3];

        if (alpha > 50) {
          // Particles bay từ vị trí ngẫu nhiên vào
          var angle = Math.random() * Math.PI * 2;
          var distance = Math.random() * 80 + 60;
          var speed = Math.random() * 0.2 + 0.15;
          
          this.particles.push({
            x: x + Math.cos(angle) * distance,
            y: y + Math.sin(angle) * distance,
            tx: x,
            ty: y,
            vx: -Math.cos(angle) * speed,
            vy: -Math.sin(angle) * speed,
            originalX: x,
            originalY: y,
            color: 'rgb(' + r + ',' + g + ',' + b + ')',
            opacity: 0,
            targetOpacity: 1
          });
        }
      }
    }
  };

  ParticleSlider.prototype.createParticlesFromText = function(text) {
    var tempCanvas = document.createElement("canvas");
    var tctx = tempCanvas.getContext("2d");

    tempCanvas.width = this.canvas.width;
    tempCanvas.height = this.canvas.height;

    // Vẽ text lên canvas tạm
    tctx.fillStyle = "#fff";
    tctx.textAlign = "center";
    tctx.textBaseline = "middle";
    
    var lines = text.split('\n');
    
    // Tính toán font size để text vừa khít
    var maxWidth = tempCanvas.width * 0.9; // 90% width
    var maxHeight = tempCanvas.height * 0.8; // 80% height
    var fontSize = 150;
    
    // Tìm font size phù hợp
    do {
      tctx.font = "bold " + fontSize + "px Arial";
      var maxLineWidth = 0;
      
      for (var i = 0; i < lines.length; i++) {
        var lineWidth = tctx.measureText(lines[i]).width;
        if (lineWidth > maxLineWidth) {
          maxLineWidth = lineWidth;
        }
      }
      
      var lineHeight = fontSize * 1.2;
      var totalHeight = lines.length * lineHeight;
      
      if (maxLineWidth <= maxWidth && totalHeight <= maxHeight) {
        break;
      }
      
      fontSize -= 2;
    } while (fontSize > 20);
    
    tctx.font = "bold " + fontSize + "px Arial";
    
    // Vẽ text ở giữa
    var lineHeight = fontSize * 1.2;
    var startY = (tempCanvas.height - (lines.length - 1) * lineHeight) / 2;
    
    lines.forEach(function(line, i) {
      tctx.fillText(line, tempCanvas.width / 2, startY + i * lineHeight);
    });

    var data = tctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;

    this.particles = [];
    var gap = this.options.particleGap;

    for (var y = 0; y < tempCanvas.height; y += gap) {
      for (var x = 0; x < tempCanvas.width; x += gap) {

        var alpha = data[(y * tempCanvas.width + x) * 4 + 3];

        if (alpha > 128) {
          var angle = Math.random() * Math.PI * 2;
          var distance = Math.random() * 80 + 60;
          var speed = Math.random() * 0.2 + 0.15;
          
          this.particles.push({
            x: x + Math.cos(angle) * distance,
            y: y + Math.sin(angle) * distance,
            tx: x,
            ty: y,
            vx: -Math.cos(angle) * speed,
            vy: -Math.sin(angle) * speed,
            originalX: x,
            originalY: y,
            opacity: 0,
            targetOpacity: 1
          });
        }
      }
    }
  };

  ParticleSlider.prototype.createParticles = function(img) {
    var tempCanvas = document.createElement("canvas");
    var tctx = tempCanvas.getContext("2d");

    // Resize ảnh nhỏ hơn để giảm particles
    var maxWidth = 800;
    var maxHeight = 600;
    var scale = Math.min(maxWidth / img.width, maxHeight / img.height, 1);
    var imgWidth = img.width * scale;
    var imgHeight = img.height * scale;

    tempCanvas.width = this.canvas.width;
    tempCanvas.height = this.canvas.height;

    // Vẽ ảnh ở giữa
    var offsetX = (tempCanvas.width - imgWidth) / 2;
    var offsetY = (tempCanvas.height - imgHeight) / 2;
    
    tctx.drawImage(img, offsetX, offsetY, imgWidth, imgHeight);
    var data = tctx.getImageData(0, 0, tempCanvas.width, tempCanvas.height).data;

    this.particles = [];
    var gap = this.options.particleGap * 2; // Tăng gap cho ảnh để giảm particles

    for (var y = 0; y < tempCanvas.height; y += gap) {
      for (var x = 0; x < tempCanvas.width; x += gap) {

        var index = (y * tempCanvas.width + x) * 4;
        var r = data[index];
        var g = data[index + 1];
        var b = data[index + 2];
        var alpha = data[index + 3];

        // Chỉ lấy pixel sáng
        var brightness = (r + g + b) / 3;
        
        if (alpha > 128 && brightness > 100) {
          var angle = Math.random() * Math.PI * 2;
          var distance = Math.random() * 100 + 50;
          
          this.particles.push({
            x: x + Math.cos(angle) * distance,
            y: y + Math.sin(angle) * distance,
            tx: x,
            ty: y,
            vx: 0,
            vy: 0,
            originalX: x,
            originalY: y
          });
        }
      }
    }
  };

  ParticleSlider.prototype.animate = function() {
    var _this = this;
    this.animating = true;

    (function render() {
      _this.ctx.clearRect(0, 0, _this.canvas.width, _this.canvas.height);
      _this.ctx.fillStyle = _this.options.color;

      _this.time += 0.01;
      
      _this.particles.forEach(function(p, i) {
        // Wave effect - tạo hiệu ứng sóng nhẹ
        var wave = Math.sin(_this.time + i * 0.01) * 0.5;
        
        // Mouse interaction - mượt hơn
        var dx = _this.mouse.x - p.x;
        var dy = _this.mouse.y - p.y;
        var distance = Math.sqrt(dx * dx + dy * dy);
        var force = _this.options.mouseForce;
        
        if (distance < 150) {
          var angle = Math.atan2(dy, dx);
          var repelDistance = (150 - distance) / 150;
          var smoothForce = repelDistance * repelDistance; // Easing
          p.vx -= Math.cos(angle) * smoothForce * force * 0.15;
          p.vy -= Math.sin(angle) * smoothForce * force * 0.15;
        }

        // Move towards target with easing
        var targetDx = p.tx - p.x + wave;
        var targetDy = p.ty - p.y + wave;
        var distance = Math.sqrt(targetDx * targetDx + targetDy * targetDy);
        var force = distance * _this.options.slideSpeed;
        
        // Thêm hiệu ứng restless - dao động nhẹ nhàng
        if (_this.options.restless && distance < 1) {
          force += Math.random() * 0.02 - 0.01;
        }
        
        p.vx += targetDx * _this.options.slideSpeed;
        p.vy += targetDy * _this.options.slideSpeed;

        // Smooth friction - mượt mà hơn
        p.vx *= 0.96;
        p.vy *= 0.96;

        p.x += p.vx;
        p.y += p.vy;

        // Fade in/out effect
        if (p.opacity !== undefined) {
          p.opacity += (p.targetOpacity - p.opacity) * 0.03;
        }
        
        // Draw particle with opacity
        var opacity = p.opacity !== undefined ? p.opacity : 1;
        
        if (p.color) {
          var rgb = p.color.match(/\d+/g);
          _this.ctx.fillStyle = 'rgba(' + rgb[0] + ',' + rgb[1] + ',' + rgb[2] + ',' + opacity + ')';
        } else {
          var hexToRgb = function(hex) {
            var result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
            return result ? {
              r: parseInt(result[1], 16),
              g: parseInt(result[2], 16),
              b: parseInt(result[3], 16)
            } : null;
          };
          var rgb = hexToRgb(_this.options.color);
          if (rgb) {
            _this.ctx.fillStyle = 'rgba(' + rgb.r + ',' + rgb.g + ',' + rgb.b + ',' + opacity + ')';
          } else {
            _this.ctx.fillStyle = _this.options.color;
          }
        }
        
        var size = _this.options.dotSize;
        _this.ctx.fillRect(p.x - size/2, p.y - size/2, size, size);
      });

      requestAnimFrame(render);
    })();
  };

  window.ParticleSlider = ParticleSlider;

})();
