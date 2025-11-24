// app/page.js - MAIN USER FRONTEND (NEXT.JS 15 APP ROUTER)
'use client';

import React, { useState, useEffect, useRef, useMemo, createContext, useContext } from 'react';
import {
  motion,
  AnimatePresence,
  useScroll,
  useTransform,
  useSpring,
  useInView,
  useVelocity,
  useAnimationFrame,
  useMotionValue,
  useMotionTemplate
} from 'framer-motion';
import {
  ShoppingBag, User, Menu, X, ArrowRight, Instagram, Mail, Phone, Heart,
  Zap, Send, MapPin, Eye, Play, Star, Search,
  Minus, Plus, Trash2, Filter, ChevronDown, Check, AlertCircle, LogOut
} from 'lucide-react';

/* --- 0. SYSTEM & UTILS --- */
const cn = (...classes) => classes.filter(Boolean).join(' ');
const formatPrice = (price) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(price);

// THEME: Yellow Base + Black Text + Red/Blue Accents
const THEME = {
  bg: '#FFD700',
  text: '#111111',
  accentBlue: '#0033CC',
  accentRed: '#FF0033',
  white: '#FFFFFF',
  glass: 'rgba(255, 255, 255, 0.25)',
  border: '#000000'
};

// Toast Notification System
const toast = {
  success: (message) => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('toast', { detail: { type: 'success', message } });
      window.dispatchEvent(event);
    }
  },
  error: (message) => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('toast', { detail: { type: 'error', message } });
      window.dispatchEvent(event);
    }
  },
  info: (message) => {
    if (typeof window !== 'undefined') {
      const event = new CustomEvent('toast', { detail: { type: 'info', message } });
      window.dispatchEvent(event);
    }
  }
};

/* --- 1. CONTEXTS --- */
const CursorContext = createContext({ type: 'default', setType: () => {} });
const ShopContext = createContext({
  cart: [],
  wishlist: [],
  products: [],
  user: null,
  addToCart: () => {},
  removeFromCart: () => {},
  toggleWishlist: () => {},
  isCartOpen: false,
  setIsCartOpen: () => {},
  isSearchOpen: false,
  setIsSearchOpen: () => {},
  login: () => {},
  logout: () => {}
});

/* --- 2. UI COMPONENTS (EXACT SAME AS ORIGINAL) --- */

// 2.1 Ballpit (Physics Canvas)
const Ballpit = ({ count = 50, gravity = 0.5, friction = 0.9, wallBounce = 0.9, followCursor = true }) => {
  const canvasRef = useRef(null);
  const mouseRef = useRef({ x: -9999, y: -9999 });
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    let animationFrameId;
    let balls = [];
    const dpr = window.devicePixelRatio || 1;
    const resize = () => { const parent = canvas.parentElement; if(parent) { canvas.width = parent.clientWidth * dpr; canvas.height = parent.clientHeight * dpr; canvas.style.width = `${parent.clientWidth}px`; canvas.style.height = `${parent.clientHeight}px`; ctx.scale(dpr, dpr); }};
    const createBalls = () => { balls = []; const colors = ['#111111', '#0033CC', '#FF0033', '#FFFFFF']; for (let i = 0; i < count; i++) { balls.push({ x: Math.random() * (canvas.width / dpr), y: Math.random() * (canvas.height / dpr), dx: (Math.random() - 0.5) * 10, dy: (Math.random() - 0.5) * 10, radius: Math.random() * 15 + 10, color: colors[Math.floor(Math.random() * colors.length)] }); }};
    const update = () => { if(!canvas) return; const width = canvas.width / dpr; const height = canvas.height / dpr; ctx.clearRect(0, 0, width, height); balls.forEach(ball => { if (followCursor) { const dx = ball.x - mouseRef.current.x; const dy = ball.y - mouseRef.current.y; const dist = Math.sqrt(dx * dx + dy * dy); if (dist < 150) { const angle = Math.atan2(dy, dx); const force = (150 - dist) / 150; ball.dx += Math.cos(angle) * force * 1.5; ball.dy += Math.sin(angle) * force * 1.5; } } ball.dy += gravity; ball.dx *= friction; ball.dy *= friction; ball.x += ball.dx; ball.y += ball.dy; if (ball.x + ball.radius > width) { ball.x = width - ball.radius; ball.dx *= -wallBounce; } else if (ball.x - ball.radius < 0) { ball.x = ball.radius; ball.dx *= -wallBounce; } if (ball.y + ball.radius > height) { ball.y = height - ball.radius; ball.dy *= -wallBounce; } else if (ball.y - ball.radius < 0) { ball.y = ball.radius; ball.dy *= -wallBounce; } ctx.beginPath(); ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2); ctx.fillStyle = ball.color; ctx.fill(); ctx.strokeStyle = '#000'; ctx.lineWidth = 2; ctx.stroke(); }); animationFrameId = requestAnimationFrame(update);};
    const handleMouseMove = (e) => { const rect = canvas.getBoundingClientRect(); mouseRef.current = { x: e.clientX - rect.left, y: e.clientY - rect.top };};
    window.addEventListener('resize', resize);canvas.addEventListener('mousemove', handleMouseMove);resize();createBalls();update();
    return () => { window.removeEventListener('resize', resize); canvas.removeEventListener('mousemove', handleMouseMove); cancelAnimationFrame(animationFrameId);};
  }, [count, gravity, friction, wallBounce, followCursor]);
  return <canvas ref={canvasRef} className="block w-full h-full cursor-none" />;
};

// 2.2 BubbleMenu
const BubbleMenu = ({ logo, items, menuBg, menuContentColor }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="fixed bottom-8 right-8 z-[200] flex flex-col items-end pointer-events-auto">
      <AnimatePresence>
        {isOpen && (
          <motion.div className="flex flex-col gap-4 mb-6 items-end">
            {items.map((item, idx) => (
              <motion.a key={item.label} href={item.href} initial={{ opacity: 0, x: 20, scale: 0.5 }} animate={{ opacity: 1, x: 0, scale: 1 }} exit={{ opacity: 0, x: 20, scale: 0.5 }} transition={{ delay: idx * 0.08, type: 'spring', stiffness: 300, damping: 20 }} className="flex items-center gap-4 group" onClick={(e) => { e.preventDefault(); const target = document.querySelector(item.href); if (target) target.scrollIntoView({ behavior: 'smooth' }); setIsOpen(false); }}>
                <motion.span className="bg-black text-white text-xs font-black uppercase px-3 py-1 rounded-sm opacity-0 group-hover:opacity-100 transition-opacity">{item.label}</motion.span>
                <motion.div className="w-14 h-14 rounded-full flex items-center justify-center text-white border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)] transition-transform group-hover:scale-110" style={{ backgroundColor: item.hoverStyles.bgColor, color: item.hoverStyles.textColor }} whileHover={{ rotate: 0 }}>
                  {item.label === 'home' && <Star size={20} />}
                  {item.label === 'shop' && <ShoppingBag size={20} />}
                  {item.label === 'about' && <Zap size={20} />}
                  {item.label === 'contact' && <Mail size={20} />}
                </motion.div>
              </motion.a>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <motion.button onClick={() => setIsOpen(!isOpen)} whileTap={{ scale: 0.9 }} className="w-20 h-20 rounded-full flex items-center justify-center shadow-[6px_6px_0px_0px_rgba(0,0,0,1)] border-2 border-black z-50 hover:rotate-90 transition-transform duration-500 bg-white" style={{ backgroundColor: menuBg, color: menuContentColor }}>
        <motion.div animate={{ rotate: isOpen ? 45 : 0 }}>{isOpen ? <X size={32} /> : logo || <Menu size={32} />}</motion.div>
      </motion.button>
    </div>
  );
};

// 2.3 Decrypted Text Effect
const DecryptedText = ({ text, className }) => {
  const [displayText, setDisplayText] = useState(text);
  const letters = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*";
  const scramble = () => {
    let iteration = 0;
    const interval = setInterval(() => {
      setDisplayText(text.split("").map((letter, index) => {
        if (index < iteration) return text[index];
        return letters[Math.floor(Math.random() * letters.length)];
      }).join(""));
      if (iteration >= text.length) clearInterval(interval);
      iteration += 1 / 3;
    }, 30);
  };
  return <span onMouseEnter={scramble} className={className}>{displayText}</span>;
};

// 2.4 Funky Button
const FunkyButton = ({ children, onClick, className, variant = 'black', disabled = false }) => {
  const bg = variant === 'blue' ? THEME.accentBlue : variant === 'red' ? THEME.accentRed : THEME.text;
  return (
    <motion.button whileHover={{ scale: disabled ? 1 : 1.05, rotate: disabled ? 0 : -1 }} whileTap={{ scale: disabled ? 1 : 0.95 }} onClick={onClick} disabled={disabled} className={cn("relative overflow-hidden px-6 py-3 font-black uppercase tracking-wider transition-all shadow-[4px_4px_0px_rgba(0,0,0,1)] border-2 border-black disabled:opacity-50 disabled:cursor-not-allowed", className)} style={{ backgroundColor: bg, color: THEME.white }}>
      <span className="relative z-20 flex items-center justify-center gap-2">{children}</span>
    </motion.button>
  );
};

// 2.5 Liquid Cursor
const LiquidCursor = () => {
  const { type } = useContext(CursorContext);
  const mouse = { x: useMotionValue(-100), y: useMotionValue(-100) };
  useEffect(() => {
    const manageMouse = (e) => { mouse.x.set(e.clientX); mouse.y.set(e.clientY); };
    window.addEventListener("mousemove", manageMouse);
    return () => window.removeEventListener("mousemove", manageMouse);
  }, []);
  return (
    <motion.div style={{ left: mouse.x, top: mouse.y }} className={cn("fixed pointer-events-none z-[9999] bg-black rounded-full transition-all duration-300 ease-out flex items-center justify-center", type === 'hover' ? 'w-20 h-20 -ml-10 -mt-10 opacity-20 mix-blend-multiply' : 'w-4 h-4 -ml-2 -mt-2')}>
      <AnimatePresence>{type === 'hover' && (<motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="text-[10px] font-black uppercase text-white">Click</motion.div>)}</AnimatePresence>
    </motion.div>
  );
};

// 2.6 Velocity Text (Marquee)
const VelocityText = ({ baseVelocity = 5, children, className }) => {
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const velocityFactor = useTransform(smoothVelocity, [0, 1000], [0, 5], { clamp: false });
  const x = useMotionValue(0);
  const directionFactor = useRef(1);
  useAnimationFrame((t, delta) => {
    let moveBy = directionFactor.current * baseVelocity * (delta / 1000);
    if (velocityFactor.get() < 0) directionFactor.current = -1;
    else if (velocityFactor.get() > 0) directionFactor.current = 1;
    moveBy += directionFactor.current * moveBy * (1 + Math.abs(velocityFactor.get()));
    x.set(x.get() + moveBy);
  });
  return (
    <div className={cn("overflow-hidden whitespace-nowrap flex select-none", className)}>
      <motion.div className="flex gap-8 text-[10vw] font-black uppercase leading-none" style={{ x }}>
        {[...Array(4)].map((_, i) => <span key={i} className="flex gap-4">{children}</span>)}
      </motion.div>
    </div>
  );
};

// 2.7 Toast Notification Component
const ToastContainer = () => {
  const [toasts, setToasts] = useState([]);

  useEffect(() => {
    const handleToast = (e) => {
      const id = Date.now();
      setToasts(prev => [...prev, { id, ...e.detail }]);
      setTimeout(() => setToasts(prev => prev.filter(t => t.id !== id)), 3000);
    };
    window.addEventListener('toast', handleToast);
    return () => window.removeEventListener('toast', handleToast);
  }, []);

  return (
    <div className="fixed top-20 right-6 z-[300] space-y-3">
      <AnimatePresence>
        {toasts.map(t => (
          <motion.div key={t.id} initial={{ opacity: 0, x: 100 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 100 }} className={cn("px-6 py-4 rounded-lg border-2 border-black shadow-[4px_4px_0px_rgba(0,0,0,1)] font-bold flex items-center gap-3 min-w-[300px]", t.type === 'success' ? 'bg-green-400' : t.type === 'error' ? 'bg-red-400' : 'bg-blue-400')}>
            {t.type === 'success' && <Check size={20} />}
            {t.type === 'error' && <AlertCircle size={20} />}
            {t.type === 'info' && <Zap size={20} />}
            <span>{t.message}</span>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

/* --- 3. CORE COMPONENTS --- */

// 3.1 Product Card (WITH VARIANTS)
const ProductCard = React.forwardRef(({ product, onAdd, onView, isLiked, onToggleLike }, ref) => {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const rotateX = useTransform(y, [-100, 100], [5, -5]);
  const rotateY = useTransform(x, [-100, 100], [-5, 5]);
  
  const isLowStock = product.totalStock > 0 && product.totalStock < 5;
  const isOutOfStock = product.totalStock === 0;

  return (
    <motion.div ref={ref} layout initial={{ opacity: 0, scale: 0.9 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true }} style={{ rotateX, rotateY, perspective: 1000 }} className="relative w-full group cursor-none" onMouseMove={(e) => { const rect = e.currentTarget.getBoundingClientRect(); x.set(e.clientX - rect.left - rect.width / 2); y.set(e.clientY - rect.top - rect.height / 2); }} onMouseLeave={() => { x.set(0); y.set(0); }}>
      <div className="absolute -top-4 -right-4 w-24 h-24 bg-blue-600 rounded-full blur-2xl opacity-0 group-hover:opacity-40 transition-opacity duration-500" />
      <div className="absolute -bottom-4 -left-4 w-32 h-32 bg-red-600 rounded-full blur-2xl opacity-0 group-hover:opacity-40 transition-opacity duration-500" />
      
      <div className="relative overflow-hidden rounded-2xl border-2 border-black bg-white/20 backdrop-blur-md shadow-lg hover:shadow-2xl transition-all duration-300">
        <div className="relative aspect-[4/5] overflow-hidden bg-gray-100" onClick={onView}>
          <motion.img src={product.images?.[0]?.url || product.img} alt={product.name} className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
          
          {isLowStock && (
            <div className="absolute top-0 left-0 w-full bg-red-600 text-white overflow-hidden py-1">
              <motion.div animate={{ x: ["0%", "-50%"] }} transition={{ repeat: Infinity, ease: "linear", duration: 5 }} className="whitespace-nowrap font-mono text-xs font-bold uppercase flex gap-4">
                <span>Hurry Up • Only {product.totalStock} Left • Hurry Up • Only {product.totalStock} Left •</span>
              </motion.div>
            </div>
          )}
          
          {isOutOfStock && (
            <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
              <span className="text-white font-black text-2xl uppercase rotate-12 border-4 border-white px-6 py-3">Out of Stock</span>
            </div>
          )}
          
          {!isOutOfStock && (
            <div className="absolute inset-x-0 bottom-0 p-4 translate-y-full group-hover:translate-y-0 transition-transform duration-300 ease-out bg-gradient-to-t from-black/80 to-transparent">
              <button onClick={(e) => { e.stopPropagation(); onAdd(); }} className="w-full py-3 bg-white text-black font-black uppercase text-sm tracking-wider hover:bg-yellow-400 transition-colors flex items-center justify-center gap-2 shadow-lg">
                Quick Add <ShoppingBag size={16} />
              </button>
            </div>
          )}
          
          <button onClick={(e) => { e.stopPropagation(); onToggleLike(); }} className="absolute top-3 right-3 p-2 bg-white/80 backdrop-blur rounded-full hover:bg-red-50 transition-colors z-20">
            <Heart size={20} className={isLiked ? "fill-red-600 text-red-600" : "text-black"} />
          </button>
        </div>
        
        <div className="p-5 bg-white/40 backdrop-blur-lg border-t-2 border-black">
          <div className="flex justify-between items-start mb-2">
            <div>
              <p className="text-xs font-bold uppercase text-blue-800 tracking-wider mb-1">{product.category?.name || product.cat}</p>
              <h3 className="text-xl font-black uppercase leading-none">{product.name}</h3>
            </div>
            <div className="text-right">
              <span className="block text-lg font-black">{formatPrice(product.price)}</span>
            </div>
          </div>
          <div className="h-0 group-hover:h-auto overflow-hidden transition-all duration-300">
            <p className="text-xs font-medium opacity-80 pt-2 leading-relaxed line-clamp-2">{product.shortDesc || product.desc}</p>
          </div>
        </div>
      </div>
    </motion.div>
  );
});

// 3.2 Cart Drawer (WITH VARIANT DISPLAY)
const CartDrawer = () => {
  const { cart, removeFromCart, isCartOpen, setIsCartOpen, user } = useContext(ShopContext);
  const [quantities, setQuantities] = useState({});
  
  const total = cart.reduce((acc, item) => acc + (item.price * (quantities[item._id] || item.quantity || 1)), 0);

  const updateQuantity = (itemId, delta) => {
    setQuantities(prev => ({
      ...prev,
      [itemId]: Math.max(1, (prev[itemId] || 1) + delta)
    }));
  };

 // FIND THIS FUNCTION IN CartDrawer AND UPDATE:

const handleCheckout = async () => {
  if (!user) {
    toast.error('Please login to checkout');
    return;
  }
  
  try {
    const res = await fetch('/api/user/checkout', { // ← CHANGED
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ items: cart })
    });
    const data = await res.json();
    if (data.success) {
      window.location.href = '/checkout';
    }
  } catch (error) {
    toast.error('Checkout failed');
  }
};

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 0.5 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black z-[150] backdrop-blur-sm" onClick={() => setIsCartOpen(false)} />
          <motion.div initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '100%' }} transition={{ type: 'spring', damping: 25, stiffness: 200 }} className="fixed right-0 top-0 h-full w-full md:w-[500px] z-[160] bg-[#FFD700] flex flex-col border-l-4 border-black">
            <div className="p-8 border-b-4 border-black flex justify-between items-center bg-white">
              <h2 className="text-4xl font-black uppercase tracking-tighter">Stash ({cart.length})</h2>
              <button onClick={() => setIsCartOpen(false)} className="hover:rotate-90 transition-transform"><X size={32}/></button>
            </div>
            
            <div className="flex-1 overflow-y-auto p-6 space-y-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-50">
                  <ShoppingBag size={64} className="mb-6 stroke-1"/>
                  <p className="font-black text-xl uppercase">Empty Stash</p>
                </div>
              ) : (
                cart.map((item, idx) => (
                  <motion.div key={`${item._id}-${idx}`} layout initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className="flex gap-4 items-center bg-white border-2 border-black p-3 shadow-[4px_4px_0px_rgba(0,0,0,1)]">
                    <div className="w-20 h-20 bg-gray-200 border-2 border-black shrink-0">
                      <img src={item.product?.images?.[0]?.url || item.img} className="w-full h-full object-cover" alt={item.product?.name || item.name}/>
                    </div>
                    <div className="flex-1">
                      <div className="flex justify-between items-start mb-1">
                        <h3 className="font-black uppercase text-sm leading-none">{item.product?.name || item.name}</h3>
                        <button onClick={() => removeFromCart(item._id)} className="text-red-600 hover:scale-110"><Trash2 size={16}/></button>
                      </div>
                      {item.variant && (
                        <p className="text-xs font-mono text-gray-600 mb-1">
                          {item.variant.size} • {item.variant.color}
                        </p>
                      )}
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-lg">{formatPrice(item.price)}</span>
                        <div className="flex items-center gap-2 border-2 border-black">
                          <button onClick={() => updateQuantity(item._id, -1)} className="p-1 hover:bg-gray-200"><Minus size={14}/></button>
                          <span className="font-bold px-2">{quantities[item._id] || item.quantity || 1}</span>
                          <button onClick={() => updateQuantity(item._id, 1)} className="p-1 hover:bg-gray-200"><Plus size={14}/></button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                ))
              )}
            </div>
            
            <div className="p-8 border-t-4 border-black bg-white">
              <div className="flex justify-between text-2xl font-black uppercase mb-6">
                <span>Total</span>
                <span>{formatPrice(total)}</span>
              </div>
              <FunkyButton onClick={handleCheckout} className="w-full" variant="black" disabled={cart.length === 0}>
                Secure Checkout
              </FunkyButton>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

// 3.3 Login/Signup Modal
// FIND THIS COMPONENT AND UPDATE handleSubmit:

const AuthModal = ({ isOpen, onClose, onSuccess }) => {
  const [mode, setMode] = useState('login');
  const [formData, setFormData] = useState({ name: '', email: '', password: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    
    try {
      // ← CHANGED BOTH ENDPOINTS
      const endpoint = mode === 'login' ? '/api/user/auth/login' : '/api/user/auth/signup';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      
      const data = await res.json();
      
      if (data.success) {
        localStorage.setItem('token', data.token);
        toast.success(mode === 'login' ? 'Welcome back!' : 'Account created!');
        onSuccess(data.user);
        onClose();
      } else {
        toast.error(data.error || 'Authentication failed');
      }
    } catch (error) {
      toast.error('Something went wrong');
    } finally {
      setLoading(false);
    }
  };


  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[300] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={onClose}>
          <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="w-full max-w-md bg-[#FFD700] rounded-none border-4 border-black overflow-hidden shadow-[20px_20px_0px_0px_rgba(255,255,255,0.2)]" onClick={e => e.stopPropagation()}>
            <div className="p-8 bg-white border-b-4 border-black flex justify-between items-center">
              <h2 className="text-3xl font-black uppercase">{mode === 'login' ? 'Login' : 'Sign Up'}</h2>
              <button onClick={onClose} className="hover:rotate-90 transition-transform"><X size={28}/></button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 space-y-6">
              {mode === 'signup' && (
                <div>
                  <label className="block font-bold uppercase text-sm mb-2">Name</label>
                  <input type="text" required value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-blue-400" placeholder="Your Name" />
                </div>
              )}
              
              <div>
                <label className="block font-bold uppercase text-sm mb-2">Email</label>
                <input type="email" required value={formData.email} onChange={e => setFormData({...formData, email: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-blue-400" placeholder="you@example.com" />
              </div>
              
              <div>
                <label className="block font-bold uppercase text-sm mb-2">Password</label>
                <input type="password" required value={formData.password} onChange={e => setFormData({...formData, password: e.target.value})} className="w-full px-4 py-3 border-2 border-black font-bold focus:outline-none focus:ring-4 focus:ring-blue-400" placeholder="••••••••" />
              </div>
              
              <FunkyButton type="submit" className="w-full" variant="black" disabled={loading}>
                {loading ? 'Loading...' : mode === 'login' ? 'Login' : 'Create Account'}
              </FunkyButton>
              
              <button type="button" onClick={() => setMode(mode === 'login' ? 'signup' : 'login')} className="w-full text-center font-bold text-sm underline hover:no-underline">
                {mode === 'login' ? "Don't have an account? Sign up" : 'Already have an account? Login'}
              </button>
            </form>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

/* --- 4. PAGE SECTIONS --- */

const Hero = () => {
  const { scrollY } = useScroll();
  const y = useTransform(scrollY, [0, 500], [0, 150]);
  return (
    <section id="home" className="relative min-h-screen flex flex-col justify-center px-6 pt-20 overflow-hidden bg-[#FFD700]">
      <div className="absolute inset-0 opacity-[0.05] pointer-events-none mix-blend-multiply" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg width='6' height='6' viewBox='0 0 6 6' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='%23000000' fill-opacity='1' fill-rule='evenodd'%3E%3Cpath d='M5 0h1L0 6V5zM6 5v1H5z'/%3E%3C/g%3E%3C/svg%3E")` }}></div>
      
      <div className="relative z-10 max-w-[95vw] mx-auto text-center md:text-left">
        <motion.div style={{ y }} className="relative">
          <div className="overflow-hidden">
            <motion.h1 initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ duration: 0.8, ease: [0.33, 1, 0.68, 1] }} className="text-[14vw] leading-[0.8] font-black tracking-tighter uppercase text-black">
              <DecryptedText text="Future" />
            </motion.h1>
          </div>
          <div className="overflow-hidden">
            <motion.h1 initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.1, ease: [0.33, 1, 0.68, 1] }} className="text-[14vw] leading-[0.8] font-black tracking-tighter uppercase text-transparent stroke-2" style={{ WebkitTextStroke: `3px #000` }}>
              Gully
            </motion.h1>
          </div>
          <div className="overflow-hidden">
            <motion.h1 initial={{ y: "100%" }} animate={{ y: 0 }} transition={{ duration: 0.8, delay: 0.2, ease: [0.33, 1, 0.68, 1] }} className="text-[14vw] leading-[0.8] font-black tracking-tighter uppercase text-blue-700 mix-blend-darken">
              Couture
            </motion.h1>
          </div>
          <div className="mt-12 flex flex-col md:flex-row items-center gap-8">
            <FunkyButton onClick={() => document.getElementById('shop')?.scrollIntoView({ behavior: 'smooth' })} variant="black" className="text-xl px-12 py-5">
              Explore Drop
            </FunkyButton>
            <p className="max-w-xs font-mono text-sm font-bold opacity-100 text-left border-l-4 border-black pl-4">
              // SYSTEM_READY <br/> // BOMBAY_2026_EDITION
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

const ShopSection = () => {
  const [filter, setFilter] = useState('All');
  const [sort, setSort] = useState('Featured');
  const { products, addToCart, setIsCartOpen, toggleWishlist, wishlist } = useContext(ShopContext);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedVariant, setSelectedVariant] = useState(null);
  const [categories, setCategories] = useState(['All']);

  useEffect(() => {
    const cats = ['All', ...new Set(products.map(p => p.category?.name).filter(Boolean))];
    setCategories(cats);
  }, [products]);

  const filteredProducts = useMemo(() => {
    let result = [...products];
    if (filter !== 'All') result = result.filter(p => p.category?.name === filter);
    if (sort === 'Price: Low to High') result.sort((a, b) => a.price - b.price);
    if (sort === 'Price: High to Low') result.sort((a, b) => b.price - a.price);
    if (sort === 'Newest') result.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    return result;
  }, [products, filter, sort]);

  const handleAddToCart = async (product, variant) => {
    if (!variant && product.variants?.length > 0) {
      toast.error('Please select size and color');
      return;
    }
    
    await addToCart(product, variant);
    setIsCartOpen(true);
  };

  return (
    <section id="shop" className="py-32 relative z-10 bg-[#FFD700]">
      <div className="mb-20 border-y-4 border-black bg-white text-black py-4 transform -skew-y-2">
        <VelocityText baseVelocity={2}>
          <span className="text-blue-700">NEW DROPS</span> ✦ <span className="text-red-600">LIMITED</span> ✦ MUMBAI MADE ✦
        </VelocityText>
      </div>
      
      <div className="max-w-[1600px] mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-center mb-16 gap-6 bg-white/50 backdrop-blur-md p-6 rounded-2xl border-2 border-black shadow-[8px_8px_0px_0px_rgba(0,0,0,1)]">
          <div className="flex flex-wrap gap-3">
            {categories.map(cat => (
              <button key={cat} onClick={() => setFilter(cat)} className={`px-6 py-2 rounded-full font-bold uppercase text-sm border-2 border-black transition-all ${filter === cat ? 'bg-black text-white' : 'bg-transparent hover:bg-white'}`}>
                {cat}
              </button>
            ))}
          </div>
          <div className="relative group">
            <button className="flex items-center gap-2 font-bold uppercase border-2 border-black px-4 py-2 rounded-lg bg-white hover:bg-gray-50">
              Sort: {sort} <ChevronDown size={16}/>
            </button>
            <div className="absolute top-full right-0 mt-2 w-56 bg-white border-2 border-black rounded-lg shadow-xl overflow-hidden hidden group-hover:block z-50">
              {['Featured', 'Newest', 'Price: Low to High', 'Price: High to Low'].map(s => (
                <button key={s} onClick={() => setSort(s)} className="block w-full text-left px-4 py-3 hover:bg-yellow-200 font-bold text-sm text-black border-b border-black last:border-0">
                  {s}
                </button>
              ))}
            </div>
          </div>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16">
          <AnimatePresence mode='popLayout'>
            {filteredProducts.map(product => (
              <ProductCard key={product._id} product={product} isLiked={wishlist.includes(product._id)} onToggleLike={() => toggleWishlist(product._id)} onAdd={() => handleAddToCart(product, product.variants?.[0])} onView={() => { setSelectedProduct(product); setSelectedVariant(product.variants?.[0] || null); }} />
            ))}
          </AnimatePresence>
        </div>
      </div>
      
      {/* Product Quick View Modal */}
      <AnimatePresence>
        {selectedProduct && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/80 backdrop-blur-md" onClick={() => setSelectedProduct(null)}>
            <motion.div layoutId={`product-${selectedProduct._id}`} className="w-full max-w-5xl bg-[#FFD700] rounded-none border-4 border-black overflow-hidden grid md:grid-cols-2 shadow-[20px_20px_0px_0px_rgba(255,255,255,0.2)]" onClick={e => e.stopPropagation()}>
              <div className="relative h-[400px] md:h-full bg-white border-r-4 border-black">
                <img src={selectedProduct.images?.[0]?.url || selectedProduct.img} className="w-full h-full object-cover" alt={selectedProduct.name} />
              </div>
              <div className="p-10 flex flex-col bg-white max-h-[600px] overflow-y-auto">
                <div className="flex justify-between items-start mb-6">
                  <h2 className="text-5xl font-black uppercase leading-[0.8]">{selectedProduct.name}</h2>
                  <button onClick={() => setSelectedProduct(null)} className="hover:rotate-90 transition-transform"><X size={32}/></button>
                </div>
                <div className="mb-8">
                  <span className="text-3xl font-black text-blue-700">{formatPrice(selectedProduct.price)}</span>
                  {selectedProduct.totalStock > 0 && selectedProduct.totalStock < 5 && (
                    <span className="ml-4 text-xs font-bold uppercase bg-red-100 text-red-600 px-2 py-1 border border-red-600 rounded">Only {selectedProduct.totalStock} Left</span>
                  )}
                </div>
                <p className="opacity-100 font-medium leading-relaxed mb-6 text-lg border-l-4 border-yellow-400 pl-4">{selectedProduct.description || selectedProduct.desc}</p>
                
                {/* Variant Selection */}
                {selectedProduct.variants && selectedProduct.variants.length > 0 && (
                  <div className="mb-8 space-y-4">
                    <div>
                      <label className="block font-bold uppercase text-sm mb-2">Size</label>
                      <div className="flex gap-2 flex-wrap">
                        {[...new Set(selectedProduct.variants.map(v => v.size))].map(size => (
                          <button key={size} onClick={() => setSelectedVariant(selectedProduct.variants.find(v => v.size === size))} className={`px-4 py-2 border-2 border-black font-bold ${selectedVariant?.size === size ? 'bg-black text-white' : 'bg-white hover:bg-gray-100'}`}>
                            {size}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block font-bold uppercase text-sm mb-2">Color</label>
                      <div className="flex gap-2 flex-wrap">
                        {[...new Set(selectedProduct.variants.map(v => v.color))].map(color => (
                          <button key={color} onClick={() => setSelectedVariant(selectedProduct.variants.find(v => v.color === color))} className={`px-4 py-2 border-2 border-black font-bold ${selectedVariant?.color === color ? 'bg-black text-white' : 'bg-white hover:bg-gray-100'}`}>
                            {color}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
                
                <div className="mt-auto space-y-4">
                  <FunkyButton onClick={() => { handleAddToCart(selectedProduct, selectedVariant); setSelectedProduct(null); }} className="w-full justify-center text-lg py-4" variant="black" disabled={selectedProduct.totalStock === 0}>
                    {selectedProduct.totalStock === 0 ? 'Out of Stock' : 'Add To Stash'} <ArrowRight size={20}/>
                  </FunkyButton>
                  <p className="text-center text-xs font-mono opacity-60">FREE SHIPPING TO MUMBAI • 7 DAY RETURNS</p>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
};

const Navbar = ({ cartCount, onOpenCart, user, onLogin, onLogout }) => {
  const { setType } = useContext(CursorContext);
  const [showUserMenu, setShowUserMenu] = useState(false);
  
  return (
    <nav className="fixed top-0 w-full z-[100] px-6 py-6 flex justify-between items-center mix-blend-difference text-white">
      <div className="font-black text-3xl uppercase tracking-tighter cursor-pointer hover:scale-105 transition-transform" onMouseEnter={() => setType('hover')} onMouseLeave={() => setType('default')}>
        Gully<span className="text-blue-500">.</span>26
      </div>
      <div className="flex items-center gap-6 font-mono text-sm font-bold bg-white/10 backdrop-blur-md px-6 py-3 rounded-full border border-white/20">
        <button onClick={onOpenCart} className="hover:text-yellow-400 flex items-center gap-2">
          STASH ({cartCount})
        </button>
        <div className="relative">
          <button onClick={() => user ? setShowUserMenu(!showUserMenu) : onLogin()} className="w-8 h-8 rounded-full bg-yellow-400 text-black flex items-center justify-center font-black border-2 border-transparent hover:border-white transition-colors">
            {user ? user.name[0].toUpperCase() : <User size={16}/>}
          </button>
          {showUserMenu && user && (
            <div className="absolute top-full right-0 mt-2 w-48 bg-white text-black border-2 border-black rounded-lg shadow-xl overflow-hidden">
              <div className="px-4 py-3 border-b border-black">
                <p className="font-bold text-sm">{user.name}</p>
                <p className="text-xs opacity-60">{user.email}</p>
              </div>
              <button className="w-full px-4 py-3 text-left hover:bg-yellow-200 font-bold text-sm border-b border-black">Orders</button>
              <button className="w-full px-4 py-3 text-left hover:bg-yellow-200 font-bold text-sm border-b border-black">Wishlist</button>
              <button onClick={onLogout} className="w-full px-4 py-3 text-left hover:bg-red-200 font-bold text-sm flex items-center gap-2">
                <LogOut size={14}/> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

const Footer = () => (
  <footer id="contact" className="py-20 px-6 bg-black text-white border-t-8 border-blue-600">
    <div className="max-w-7xl mx-auto grid md:grid-cols-4 gap-12">
      <div className="col-span-2">
        <h2 className="text-[5vw] leading-none font-black uppercase tracking-tighter mb-6">Gully<br/>Style</h2>
        <p className="max-w-md font-medium opacity-70 text-lg">
          Redefining Indian streetwear with a cyberpunk edge. Designed in Bombay, shipped to the multiverse.
        </p>
      </div>
      <div>
        <h3 className="font-bold uppercase mb-4 tracking-wider text-yellow-400">Collections</h3>
        <ul className="space-y-3 font-bold text-lg">
          <li className="hover:text-blue-400 cursor-pointer">New Arrivals</li>
          <li className="hover:text-blue-400 cursor-pointer">Best Sellers</li>
          <li className="hover:text-blue-400 cursor-pointer">Accessories</li>
          <li className="hover:text-blue-400 cursor-pointer">Tech-Wear</li>
        </ul>
      </div>
      <div>
        <h3 className="font-bold uppercase mb-4 tracking-wider text-yellow-400">Social</h3>
        <ul className="space-y-3 font-bold text-lg">
          <li className="hover:text-red-500 cursor-pointer flex items-center gap-2"><Instagram size={18}/> Instagram</li>
          <li className="hover:text-red-500 cursor-pointer flex items-center gap-2"><MapPin size={18}/> Bandra, Mumbai</li>
          <li className="hover:text-red-500 cursor-pointer flex items-center gap-2"><Mail size={18}/> hello@gully.in</li>
        </ul>
      </div>
    </div>
    <div className="max-w-7xl mx-auto mt-20 pt-8 border-t border-gray-800 flex justify-between text-xs font-mono opacity-50">
      <p>© 2026 GULLY STYLE INC.</p>
      <p>POWERED BY VADA PAV & CODE</p>
    </div>
  </footer>
);

/* --- 5. MAIN APP --- */
export default function Home() {
  const [cursorType, setCursorType] = useState('default');
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [products, setProducts] = useState([]);
  const [user, setUser] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [showAuthModal, setShowAuthModal] = useState(false);

  // Fetch products on mount
  useEffect(() => {
    fetchProducts();
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const token = localStorage.getItem('token');
    if (token) {
      try {
        const res = await fetch('/api/auth/me', {
          headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await res.json();
        if (data.success) {
          setUser(data.user);
          fetchCart();
          fetchWishlist();
        }
      } catch (error) {
        console.error('Auth check failed:', error);
      }
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await fetch('/api/products');
      const data = await res.json();
      if (data.success) {
        setProducts(data.products);
      }
    } catch (error) {
      console.error('Failed to fetch products:', error);
    }
  };

  const fetchCart = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/cart', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setCart(data.cart.items || []);
      }
    } catch (error) {
      console.error('Failed to fetch cart:', error);
    }
  };

  const fetchWishlist = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/wishlist', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (data.success) {
        setWishlist(data.wishlist);
      }
    } catch (error) {
      console.error('Failed to fetch wishlist:', error);
    }
  };

  const addToCart = async (product, variant) => {
    if (!user) {
      toast.error('Please login to add to cart');
      setShowAuthModal(true);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/cart', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          productId: product._id,
          variant: variant,
          quantity: 1
        })
      });
      
      const data = await res.json();
      if (data.success) {
        setCart(data.cart.items);
        toast.success('Added to cart!');
      } else {
        toast.error(data.error || 'Failed to add to cart');
      }
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const removeFromCart = async (itemId) => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch(`/api/cart/${itemId}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      
      const data = await res.json();
      if (data.success) {
        setCart(data.cart.items);
        toast.success('Removed from cart');
      }
    } catch (error) {
      toast.error('Failed to remove item');
    }
  };

  const toggleWishlist = async (productId) => {
    if (!user) {
      toast.error('Please login to manage wishlist');
      setShowAuthModal(true);
      return;
    }

    try {
      const token = localStorage.getItem('token');
      const res = await fetch('/api/wishlist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ productId })
      });
      
      const data = await res.json();
      if (data.success) {
        setWishlist(data.wishlist);
        toast.success(data.added ? 'Added to wishlist' : 'Removed from wishlist');
      }
    } catch (error) {
      toast.error('Failed to update wishlist');
    }
  };

  const logout = () => {
    localStorage.removeItem('token');
    setUser(null);
    setCart([]);
    setWishlist([]);
    toast.info('Logged out successfully');
  };

  const menuItems = [
    { label: 'home', href: '#home', ariaLabel: 'Home', rotation: -8, hoverStyles: { bgColor: '#3b82f6', textColor: '#ffffff' } },
    { label: 'shop', href: '#shop', ariaLabel: 'Shop', rotation: 8, hoverStyles: { bgColor: '#10b981', textColor: '#ffffff' } },
    { label: 'about', href: '#home', ariaLabel: 'About', rotation: 8, hoverStyles: { bgColor: '#f59e0b', textColor: '#ffffff' } },
    { label: 'contact', href: '#contact', ariaLabel: 'Contact', rotation: -8, hoverStyles: { bgColor: '#8b5cf6', textColor: '#ffffff' } }
  ];

  return (
    <ShopContext.Provider value={{ cart, wishlist, products, user, addToCart, removeFromCart, toggleWishlist, isCartOpen, setIsCartOpen, isSearchOpen, setIsSearchOpen, login: () => setShowAuthModal(true), logout }}>
      <CursorContext.Provider value={{ type: cursorType, setType: setCursorType }}>
        <div className="min-h-screen cursor-none font-sans selection:bg-black selection:text-yellow-400 overflow-x-hidden bg-[#FFD700]">
          <LiquidCursor />
          <ToastContainer />
          <CartDrawer />
          <AuthModal isOpen={showAuthModal} onClose={() => setShowAuthModal(false)} onSuccess={(user) => { setUser(user); fetchCart(); fetchWishlist(); }} />
          
          <Navbar cartCount={cart.length} onOpenCart={() => setIsCartOpen(true)} user={user} onLogin={() => setShowAuthModal(true)} onLogout={logout} />
          
          <main>
            <Hero />
            
            <section className="w-full border-y-4 border-black relative overflow-hidden h-[500px] bg-white">
              <div className="absolute top-6 left-6 z-20 pointer-events-none mix-blend-exclusion text-white">
                <h2 className="text-6xl font-black uppercase">Play<br/>Area.</h2>
              </div>
              <Ballpit count={100} gravity={0.7} friction={0.8} wallBounce={0.95} followCursor={true} />
            </section>
            
            <ShopSection />
          </main>
          
          <Footer />
          
          <BubbleMenu logo={<span style={{ fontWeight: 900, fontSize: '1.2rem' }}>RB</span>} items={menuItems} menuAriaLabel="Toggle navigation" menuBg="#ffffff" menuContentColor="#111111" />
          
          <div className="fixed inset-0 pointer-events-none opacity-[0.06] z-[9999] mix-blend-overlay" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noiseFilter'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.8' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noiseFilter)' opacity='1'/%3E%3C/svg%3E")` }} />
        </div>
      </CursorContext.Provider>
    </ShopContext.Provider>
  );
}