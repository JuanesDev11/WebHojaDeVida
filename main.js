/* ============================================================
  main.js — Juan Esteban Clavijo — CV interactivo

  Descripción (en lenguaje sencillo):
  Este fichero añade pequeñas animaciones y mejoras visuales
  a la página personal: un cursor personalizado, partículas
  de fondo, contadores que suben, efecto de 'máquina de escribir',
  y detalles de navegación. Todo está hecho para que la web se
  vea más viva sin tocar la funcionalidad principal.

  Si necesitas que lo explique aún más o quite alguna parte,
  dímelo y lo ajusto.
============================================================ */

// ─── CURSOR PERSONALIZADO ────────────────────────────────────
/* Cursor personalizado
 - Crea dos elementos que siguen el ratón: uno pequeño (punto)
   y otro más grande (borde). El borde cambia cuando pasas el ratón
   por enlaces o botones para dar feedback visual.
 - No interfiere con los clicks (pointerEvents: none).
*/
(function initCursor() {
  const cursor = document.createElement('div');
  const cursorDot = document.createElement('div');

  cursor.id = 'custom-cursor';
  cursorDot.id = 'cursor-dot';

  Object.assign(cursor.style, {
    position: 'fixed',
    top: '0', left: '0',
    width: '28px', height: '28px',
    border: '1.5px solid rgba(232,22,42,0.7)',
    borderRadius: '0',
    clipPath: 'polygon(0 0, calc(100% - 8px) 0, 100% 8px, 100% 100%, 8px 100%, 0 calc(100% - 8px))',
    transform: 'translate(-50%,-50%)',
    pointerEvents: 'none',
    zIndex: '99998',
    transition: 'transform 0.08s ease, width 0.15s ease, height 0.15s ease, opacity 0.2s',
  });

  Object.assign(cursorDot.style, {
    position: 'fixed',
    top: '0', left: '0',
    width: '4px', height: '4px',
    background: '#e8162a',
    transform: 'translate(-50%,-50%)',
    pointerEvents: 'none',
    zIndex: '99999',
  });

  document.body.appendChild(cursor);
  document.body.appendChild(cursorDot);

  let mouseX = 0, mouseY = 0;
  let curX = 0, curY = 0;

  document.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    cursorDot.style.left = mouseX + 'px';
    cursorDot.style.top = mouseY + 'px';
  });

  function animateCursor() {
    curX += (mouseX - curX) * 0.12;
    curY += (mouseY - curY) * 0.12;
    cursor.style.left = curX + 'px';
    cursor.style.top = curY + 'px';
    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  document.querySelectorAll('a, button, .preview-card, .skill-item, .stat').forEach(el => {
    el.addEventListener('mouseenter', () => {
      cursor.style.width = '42px';
      cursor.style.height = '42px';
      cursor.style.borderColor = '#ff2d42';
    });
    el.addEventListener('mouseleave', () => {
      cursor.style.width = '28px';
      cursor.style.height = '28px';
      cursor.style.borderColor = 'rgba(232,22,42,0.7)';
    });
  });
})();


// ─── COUNTER ANIMADO ─────────────────────────────────────────
/* Contadores animados
 - Hace que los números crezcan suavemente desde 0 hasta el valor
   objetivo cuando la sección entra en pantalla (al hacer scroll).
 - Usa un intervalo para animar y un IntersectionObserver para activar
   la animación solo cuando el elemento se ve.
*/
function animateCounter(el, target, duration) {
  let start = 0;
  const step = target / (duration / 16);
  const timer = setInterval(() => {
    start = Math.min(start + step, target);
    el.textContent = Math.floor(start) + (el.dataset.suffix !== undefined ? el.dataset.suffix : '+');
    if (start >= target) {
      el.textContent = target + (el.dataset.suffix !== undefined ? el.dataset.suffix : '+');
      clearInterval(timer);
    }
  }, 16);
}

function initCounters() {
  const counters = document.querySelectorAll('.stat-num[data-target]');
  if (!counters.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        const el = entry.target;
        animateCounter(el, parseInt(el.dataset.target), 1200);
        observer.unobserve(el);
      }
    });
  }, { threshold: 0.5 });

  counters.forEach(c => observer.observe(c));
}


// ─── Efectos de escritura ──────────
function typeText(el, text, speed, callback) {
  el.textContent = '';
  let i = 0;
  const cursor = document.createElement('span');
  cursor.textContent = '█';
  cursor.style.cssText = 'color:#e8162a;animation:blink 0.8s step-end infinite;font-family:var(--mono)';
  el.appendChild(cursor);

  const interval = setInterval(() => {
    if (i < text.length) {
      el.insertBefore(document.createTextNode(text[i]), cursor);
      i++;
    } else {
      clearInterval(interval);
      setTimeout(() => cursor.remove(), 1500);
      if (callback) callback();
    }
  }, speed);
}

/* Efecto de escritura (tipo máquina)
 - Escribe palabras una a una en el elemento `statusText` y muestra
   un cursor parpadeante. Cicla entre varias frases.
 - Ideal para dar sensación de actividad o estado.
*/
function initTypingEffect() {
  const statusEl = document.getElementById('statusText');
  const phrases = ['SISTEMA_ACTIVO', 'DISPONIBLE_OPORTUNIDADES', 'FULL_STACK_DEV', 'INGENIERIA_SOFTWARE'];
  let idx = 0;

  if (!statusEl) return;

  function cycle() {
    idx = (idx + 1) % phrases.length;
    typeText(statusEl, phrases[idx], 60, () => {
      setTimeout(cycle, 3000);
    });
  }

  setTimeout(cycle, 4000);
}


// ─── GLITCH EFFECT EN HOVER ──────────────────────────────────
/* Efecto 'glitch' al pasar el ratón
 - Cuando se hace hover sobre el nombre principal, se dispara una
   pequeña animación para darle un toque moderno.
*/
function initGlitch() {
  const title = document.querySelector('.hero-name');
  if (!title) return;

  title.addEventListener('mouseover', () => {
    title.style.animation = 'glitch 0.4s steps(1) both';
    setTimeout(() => { title.style.animation = ''; }, 400);
  });
}


// ─── PARTICLES FONDO ─────────────────────────────────────────
/* Fondo de partículas
 - Dibuja puntos y líneas suaves en un canvas que ocupa toda la
   pantalla. Las partículas se mueven despacio y se atraen ligeramente
   hacia el ratón para dar dinamismo.
 - El canvas está en background y no captura eventos del ratón.
*/
function initParticles() {
  const canvas = document.createElement('canvas');
  canvas.id = 'particles-canvas';
  Object.assign(canvas.style, {
    position: 'fixed',
    top: '0', left: '0',
    width: '100%', height: '100%',
    pointerEvents: 'none',
    zIndex: '0',
    opacity: '0.5',
  });
  document.body.insertBefore(canvas, document.body.firstChild);

  const ctx = canvas.getContext('2d');
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;

  const particles = [];
  const count = 60;

  for (let i = 0; i < count; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.3,
      vy: (Math.random() - 0.5) * 0.3,
      r: Math.random() * 1.5 + 0.5,
      alpha: Math.random() * 0.5 + 0.1,
    });
  }

  let mouseX = canvas.width / 2;
  let mouseY = canvas.height / 2;
  document.addEventListener('mousemove', e => { mouseX = e.clientX; mouseY = e.clientY; });

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // líneas entre partículas cercanas
    for (let i = 0; i < particles.length; i++) {
      for (let j = i + 1; j < particles.length; j++) {
        const dx = particles[i].x - particles[j].x;
        const dy = particles[i].y - particles[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < 100) {
          ctx.beginPath();
          ctx.strokeStyle = `rgba(232,22,42,${0.12 * (1 - dist / 100)})`;
          ctx.lineWidth = 0.5;
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.stroke();
        }
      }

      // atracción suave al mouse
      const dx = mouseX - particles[i].x;
      const dy = mouseY - particles[i].y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      if (dist < 150) {
        particles[i].vx += dx * 0.00005;
        particles[i].vy += dy * 0.00005;
      }

      particles[i].x += particles[i].vx;
      particles[i].y += particles[i].vy;

      // rebote
      if (particles[i].x < 0 || particles[i].x > canvas.width) particles[i].vx *= -1;
      if (particles[i].y < 0 || particles[i].y > canvas.height) particles[i].vy *= -1;

      ctx.beginPath();
      ctx.arc(particles[i].x, particles[i].y, particles[i].r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(232,22,42,${particles[i].alpha})`;
      ctx.fill();
    }

    requestAnimationFrame(draw);
  }

  draw();

  window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  });
}


// ─── NAVBAR SCROLL ───────────────────────────────────────────
/* Navbar que cambia con el scroll
 - Si bajas un poco la página la barra de navegación oscurece su
   fondo para mejorar contraste y legibilidad.
*/
function initNavbar() {
  const nav = document.querySelector('.navbar');
  if (!nav) return;

  window.addEventListener('scroll', () => {
    if (window.scrollY > 40) {
      nav.style.background = 'rgba(8,6,8,0.98)';
    } else {
      nav.style.background = 'rgba(8,6,8,0.92)';
    }
  });
}


// ─── SCROLL REVEAL ───────────────────────────────────────────
/* Revelado de elementos al hacer scroll
 - Añade una clase con transición a tarjetas y secciones para que
   aparezcan con un suave movimiento cuando entran en pantalla.
 - Mejora la lectura al mostrar contenido por partes.
*/
function initScrollReveal() {
  const style = document.createElement('style');
  style.textContent = `
    .reveal { opacity: 0; transform: translateY(20px); transition: opacity 0.6s ease, transform 0.6s ease; }
    .reveal.visible { opacity: 1; transform: translateY(0); }
  `;
  document.head.appendChild(style);

  const targets = document.querySelectorAll(
    '.preview-card, .skill-group, .timeline-item, .edu-card, .info-card, .stat, .contact-link'
  );

  targets.forEach((el, i) => {
    el.classList.add('reveal');
    el.style.transitionDelay = (i % 4) * 0.08 + 's';
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });

  targets.forEach(el => observer.observe(el));
}


// ─── EFECTO HOVER TARJETAS SKILLS ────────────────────────────
/* Efecto simple al pasar por las skills
 - Mueve un poco el contenido hacia la derecha y cambia color al
   pasar el ratón por cada habilidad, dando sensación de botón.
*/
function initSkillsHover() {
  document.querySelectorAll('.skill-item').forEach(item => {
    item.addEventListener('mouseenter', () => {
      item.style.paddingLeft = '0.5rem';
      item.style.color = 'var(--text)';
      item.style.transition = 'padding 0.2s, color 0.2s';
    });
    item.addEventListener('mouseleave', () => {
      item.style.paddingLeft = '0';
    });
  });
}


// ─── FOOTER: TIMESTAMP ───────────────────────────────────────
/* Marca de tiempo en el footer
 - Pone una etiqueta con año y hora para indicar la versión/build
   del sitio (estético, no tiene efecto en la lógica de la página).
*/
function initFooterTimestamp() {
  const el = document.getElementById('footerCopy');
  if (!el) return;
  const now = new Date();
  const ts = `SYS_VER ${now.getFullYear()}.${now.getMonth()+1} · BUILD_OK · ${now.toLocaleTimeString('es-CO', {hour:'2-digit',minute:'2-digit'})}`;
  el.textContent = ts;
}


// ─── FORM HANDLER ────────────────────────────────────────────
/* Manejador simple del formulario de contacto
 - Valida que los campos no estén vacíos y muestra mensajes cortos
   de estado (error o éxito). Simula envío con un pequeño tiempo de
   espera y luego limpia el formulario.
 - Está expuesto globalmente para usarse desde el HTML con
   `onclick` en el formulario.
*/
function handleSubmit() {
  const nombre = document.getElementById('nombre');
  const correo = document.getElementById('correo');
  const mensaje = document.getElementById('mensaje');
  const status = document.getElementById('form-status');
  const btn = document.querySelector('.form-submit');

  if (!nombre || !correo || !mensaje) return;

  if (!nombre.value.trim() || !correo.value.trim() || !mensaje.value.trim()) {
    if (status) {
      status.textContent = '> ERROR: Campos Obligatorios Vacíos';
      status.style.color = 'var(--red)';
      status.style.display = 'block';
      setTimeout(() => { status.style.display = 'none'; }, 3000);
    }
    return;
  }

  if (btn) { btn.textContent = 'ENVIANDO...'; btn.disabled = true; }

  setTimeout(() => {
    if (status) {
      status.textContent = '> STATUS_200 · mensaje_enviado_correctamente';
      status.style.color = 'var(--red)';
      status.style.display = 'block';
      setTimeout(() => { status.style.display = 'none'; }, 4000);
    }
    nombre.value = '';
    correo.value = '';
    if (document.getElementById('asunto')) document.getElementById('asunto').value = '';
    mensaje.value = '';
    if (btn) { btn.textContent = 'Enviar mensaje →'; btn.disabled = false; }
  }, 900);
}

// Expose globally for onclick handler
window.handleSubmit = handleSubmit;


// ─── INIT ALL ─────────────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  initParticles();
  initCounters();
  initTypingEffect();
  initGlitch();
  initNavbar();
  initScrollReveal();
  initSkillsHover();
  initFooterTimestamp();
});