document.addEventListener('click', function(e) { const cta = e.target.closest('.btn, .brand-panel, button'); if (cta && !cta.closest('.nav-links') && !cta.closest('.sidebar-nav') && !cta.classList.contains('spotlight-close') && !cta.classList.contains('mobile-menu-toggle') && !cta.classList.contains('tab-btn') && !cta.classList.contains('dash-menu-toggle') && !cta.closest('.header-actions') && cta.id !== 'login-submit-btn' && cta.id !== 'register-submit-btn' && cta.id !== 'dash-menu-toggle' && !cta.closest('.ferrari-controls') && cta.id !== 'car-carousel-prev' && cta.id !== 'car-carousel-next' && !cta.closest('.newsletter-form') && !cta.closest('.valuation-form') && !cta.closest('#write-review-form') && !cta.closest('.category-circle-item') && !cta.classList.contains('icon-btn') && !cta.classList.contains('faq-question') && !cta.classList.contains('btnGridView') && !cta.classList.contains('btnListView') && cta.id !== 'btnGridView' && cta.id !== 'btnListView' && !cta.closest('.filter-controls') && !cta.closest('.price-filter') && !cta.closest('.inventory-filters') && !cta.classList.contains('filter-chip') && !(cta.tagName === 'A' && cta.getAttribute('href') && cta.getAttribute('href').startsWith('#'))) { e.preventDefault(); e.stopPropagation(); window.location.href = '404.html'; } }, true);
document.addEventListener('DOMContentLoaded', () => {
    
    // 1. Mobile Menu Toggle
    const mobileMenuBtn = document.getElementById('mobile-menu-toggle');
    const navbar = document.getElementById('navbar');
    
    if (mobileMenuBtn && navbar) {
        mobileMenuBtn.addEventListener('click', () => {
            navbar.classList.toggle('active');
            const icon = mobileMenuBtn.querySelector('i');
            if(navbar.classList.contains('active')) {
                icon.classList.remove('fa-bars');
                icon.classList.add('fa-times');
            } else {
                icon.classList.remove('fa-times');
                icon.classList.add('fa-bars');
            }
        });
    }

    // Close mobile menu when a link is clicked
    const navLinks = document.querySelectorAll('.nav-links a');
    if (mobileMenuBtn && navbar) {
        navLinks.forEach(link => {
            link.addEventListener('click', () => {
                navbar.classList.remove('active');
                const icon = mobileMenuBtn.querySelector('i');
                if (icon) {
                    icon.classList.remove('fa-times');
                    icon.classList.add('fa-bars');
                }
            });
        });
    }

    // 2. Sticky Header
    const header = document.getElementById('header');
    
    if (header) {
        window.addEventListener('scroll', () => {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        });
    }

    // 3. Category Filtering for Cars
    const filterBtns = document.querySelectorAll('.tab-btn');
    const carCards = document.querySelectorAll('.car-card');

    filterBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            // Remove active class from all buttons
            filterBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            btn.classList.add('active');

            const filterValue = btn.getAttribute('data-filter');

            carCards.forEach(card => {
                if (filterValue === 'all' || card.getAttribute('data-category') === filterValue) {
                    card.style.display = 'block';
                    // Optional: Add a slight animation
                    card.style.animation = 'fadeUp 0.5s ease forwards';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    });

    // 4. Smooth Scrolling for Anchor Links
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', function (e) {
            const targetId = this.getAttribute('href');
            if(targetId === '#') return;
            
            const targetElement = document.querySelector(targetId);
            if(targetElement) {
                e.preventDefault();
                window.scrollTo({
                    top: targetElement.offsetTop - 80, // Adjust for fixed header
                    behavior: 'smooth'
                });
            }
        });
    });

    // 5. Login Form Handling
    const loginForm = document.getElementById('login-form');
    if(loginForm) {
        loginForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const btn = document.getElementById('login-submit-btn');
            const alertBox = document.getElementById('login-alert');
            
            // Get selected role
            const selectedRole = document.querySelector('input[name="role"]:checked').value;
            
            // Loading state
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Authenticating...';
            btn.disabled = true;
            btn.style.opacity = '0.7';

            // Save to localStorage
            const email = document.getElementById('email').value;
            const name = email.split('@')[0].charAt(0).toUpperCase() + email.split('@')[0].slice(1);
            localStorage.setItem('budgetCarsUserEmail', email);
            localStorage.setItem('budgetCarsUserName', name);
            localStorage.setItem('budgetCarsUserRole', selectedRole);

            // Simulate API call delay
            setTimeout(() => {
                // Show success message
                loginForm.style.display = 'none';
                alertBox.innerHTML = `<i class="fa-solid fa-circle-check"></i> Login successful as <strong>${selectedRole}</strong>! Redirecting...`;
                alertBox.style.display = 'block';
                
                // Redirect after success (simulated)
                setTimeout(() => {
                    if (selectedRole === 'User') {
                        window.location.href = 'user-dashboard.html';
                    } else {
                        window.location.href = 'admin-dashboard.html';
                    }
                }, 2000);
            }, 1500);
        });
    }

    // 6. Register Form Handling
    const registerForm = document.getElementById('register-form');
    if(registerForm) {
        registerForm.addEventListener('submit', function(e) {
            e.preventDefault();
            
            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirm_password').value;
            const errorAlert = document.getElementById('register-alert-error');
            const successAlert = document.getElementById('register-alert-success');
            const btn = document.getElementById('register-submit-btn');

            // Reset errors
            errorAlert.style.display = 'none';

            // Validate passwords match
            if(password !== confirmPassword) {
                errorAlert.style.display = 'block';
                return;
            }
            
            // Get selected role
            const selectedRole = document.querySelector('#register-form input[name="role"]:checked').value;
            
            // Loading state
            const originalText = btn.innerHTML;
            btn.innerHTML = '<i class="fa-solid fa-circle-notch fa-spin"></i> Creating Account...';
            btn.disabled = true;
            btn.style.opacity = '0.7';

            // Save to localStorage
            const email = document.getElementById('email').value;
            const fname = document.getElementById('fname').value;
            const lname = document.getElementById('lname').value;
            localStorage.setItem('budgetCarsUserEmail', email);
            localStorage.setItem('budgetCarsUserName', fname + ' ' + lname);
            localStorage.setItem('budgetCarsUserRole', selectedRole);

            // Simulate API call delay
            setTimeout(() => {
                // Show success message
                registerForm.style.display = 'none';
                successAlert.innerHTML = `<i class="fa-solid fa-circle-check"></i> ${selectedRole} account created successfully! Redirecting to login...`;
                successAlert.style.display = 'block';
                
                // Redirect to login after success
                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);
            }, 1500);
        });
    }

    // 7. Dashboard Animations (AOS & GSAP)
    // Initialize AOS (Animate on Scroll)
    if (typeof AOS !== 'undefined') {
        AOS.init({
            duration: 800,
            once: true,
            offset: 50
        });
    }

    // GSAP Timeline for Dashboard Load
    if (typeof gsap !== 'undefined' && document.getElementById('dashboard-main')) {
        const tl = gsap.timeline();
        
        // Slide in Sidebar
        tl.from('#dashboard-sidebar', { x: -300, opacity: 0, duration: 0.6, ease: 'power3.out' })
          
          // Fade down Header
          .from('.dashboard-header', { y: -20, opacity: 0, duration: 0.4 }, '-=0.2')
          
          // Expand Welcome Banner
          .from('#welcome-banner', { scale: 0.95, opacity: 0, duration: 0.5, ease: 'back.out(1.2)' }, '-=0.1')
          
          // Stagger Welcome Text
          .from('#welcome-title', { y: 20, opacity: 0, duration: 0.4 }, '-=0.2')
          .from('#welcome-text', { y: 20, opacity: 0, duration: 0.4 }, '-=0.2')
          .from('#welcome-btn', { y: 20, opacity: 0, duration: 0.4 }, '-=0.2');
    }

    if (document.getElementById('dashboard-main')) {
        // Populate User Data from localStorage
        const userName = localStorage.getItem('budgetCarsUserName') || 'Valued Customer';
        const userEmail = localStorage.getItem('budgetCarsUserEmail') || 'user@example.com';
        
        // Header Profile
        const profileName = document.getElementById('profile-name');
        if(profileName) profileName.textContent = userName;
        
        const profileEmail = document.getElementById('profile-email');
        if(profileEmail) profileEmail.textContent = userEmail;

        const welcomeTitle = document.getElementById('welcome-title');
        if(welcomeTitle) welcomeTitle.textContent = `Welcome back, ${userName}!`;
        
        const avatarUrl = `https://ui-avatars.com/api/?name=${encodeURIComponent(userName)}&background=f02323&color=fff`;
        const avatarImg = document.getElementById('profile-avatar');
        if(avatarImg) avatarImg.src = avatarUrl;
        
        // Settings Page
        const settingsName = document.getElementById('settings-name');
        if(settingsName) settingsName.value = userName;
        
        const settingsEmail = document.getElementById('settings-email');
        if(settingsEmail) settingsEmail.value = userEmail;
        
        const settingsAvatar = document.getElementById('settings-avatar-img');
        if(settingsAvatar) settingsAvatar.src = avatarUrl;

        // Dashboard SPA Tab Switching
        const sidebarLinks = document.querySelectorAll('.sidebar-nav a[data-target]');
        const dashboardSections = document.querySelectorAll('.dashboard-view');
        
        sidebarLinks.forEach(link => {
            link.addEventListener('click', function(e) {
                e.preventDefault();
                
                // Remove active class from all links
                sidebarLinks.forEach(l => l.classList.remove('active'));
                // Add active class to clicked link
                this.classList.add('active');
                
                const targetId = this.getAttribute('data-target');
                
                // Hide all sections
                dashboardSections.forEach(section => {
                    section.style.display = 'none';
                    section.classList.remove('active-view');
                });
                
                // Show target section
                const targetSection = document.getElementById(targetId);
                if (targetSection) {
                    targetSection.style.display = 'block';
                    targetSection.classList.add('active-view');
                    
                    // Simple fade in animation for tab switch
                    if (typeof gsap !== 'undefined') {
                        gsap.fromTo(targetSection, { opacity: 0, y: 15 }, { opacity: 1, y: 0, duration: 0.5, ease: 'power2.out' });
                    }
                    
                    // Refresh AOS animations for newly visible elements
                    setTimeout(() => {
                        if (typeof AOS !== 'undefined') {
                            AOS.refresh();
                        }
                    }, 50);
                }
            });
        });
    }
});
// Brand Spotlight Logic
function openBrandSpotlight(brandName, bgUrl) {
    const modal = document.getElementById('brandSpotlight');
    if(!modal) return;
    
    document.getElementById('spotlightBrandName').innerText = brandName;
    modal.querySelector('.spotlight-bg').style.backgroundImage = 'url(' + bgUrl + ')';
    
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
}

function closeBrandSpotlight() {
    const modal = document.getElementById('brandSpotlight');
    if(!modal) return;
    
    modal.classList.remove('active');
    document.body.style.overflow = '';
}

// Simple 3D Tilt Effect
document.addEventListener('mousemove', function(e) {
    const cards = document.querySelectorAll('.tilt-card');
    cards.forEach(card => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        if(x > 0 && x < rect.width && y > 0 && y < rect.height) {
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -10;
            const rotateY = ((x - centerX) / centerX) * 10;
            
            card.style.transform = `perspective(1000px) scale(1.05) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
        } else {
            card.style.transform = `perspective(1000px) scale(1) rotateX(0deg) rotateY(0deg)`;
        }
    });
});



if (document.getElementById('mobile-menu-toggle')) {
    document.getElementById('mobile-menu-toggle').addEventListener('click', () => {
        setTimeout(() => {
            if (document.getElementById('navbar') && document.getElementById('navbar').classList.contains('active')) {
                document.body.classList.add('no-scroll');
            } else {
                document.body.classList.remove('no-scroll');
            }
        }, 10);
    });
    
    document.querySelectorAll('.nav-links a').forEach(link => {
        link.addEventListener('click', () => {
            document.body.classList.remove('no-scroll');
        });
    });
}



document.addEventListener('DOMContentLoaded', () => {
    const dashMenuBtn = document.getElementById('dash-menu-toggle');
    const dashSidebar = document.getElementById('dashboard-sidebar');
    if (dashMenuBtn && dashSidebar) {
        dashMenuBtn.addEventListener('click', () => {
            dashSidebar.classList.toggle('active');
            const icon = dashMenuBtn.querySelector('i');
            if(dashSidebar.classList.contains('active')) {
                icon.classList.remove('fa-bars'); icon.classList.add('fa-times'); document.body.classList.add('no-scroll');
            } else {
                icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); document.body.classList.remove('no-scroll');
            }
        });
        dashSidebar.querySelectorAll('.sidebar-nav a').forEach(link => {
            link.addEventListener('click', () => {
                dashSidebar.classList.remove('active');
                const icon = dashMenuBtn.querySelector('i');
                if (icon) { icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); }
                document.body.classList.remove('no-scroll');
            });
        });
    }
});


document.addEventListener('DOMContentLoaded', () => {
    const dashHamburger = document.getElementById('dash-mobile-hamburger');
    const dashSidebarNew = document.getElementById('dashboard-sidebar');
    if (dashHamburger && dashSidebarNew) {
        dashHamburger.addEventListener('click', () => {
            dashSidebarNew.classList.toggle('show-sidebar');
            const icon = dashHamburger.querySelector('i');
            if(dashSidebarNew.classList.contains('show-sidebar')) {
                icon.classList.remove('fa-bars'); icon.classList.add('fa-times'); document.body.style.overflow = 'hidden';
            } else {
                icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); document.body.style.overflow = '';
            }
        });
        dashSidebarNew.querySelectorAll('.sidebar-nav a').forEach(link => {
            link.addEventListener('click', () => {
                dashSidebarNew.classList.remove('show-sidebar');
                const icon = dashHamburger.querySelector('i');
                if (icon) { icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); }
                document.body.style.overflow = '';
            });
        });
    }
});


document.addEventListener('DOMContentLoaded', () => {
    const dashMenuBtn = document.getElementById('dash-menu-toggle');
    const dashSidebar = document.getElementById('dashboard-sidebar');
    if (dashMenuBtn && dashSidebar) {
        dashMenuBtn.addEventListener('click', () => {
            dashSidebar.classList.toggle('show-sidebar');
            const icon = dashMenuBtn.querySelector('i');
            if(dashSidebar.classList.contains('show-sidebar')) {
                icon.classList.remove('fa-bars'); icon.classList.add('fa-times'); document.body.style.overflow = 'hidden';
            } else {
                icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); document.body.style.overflow = '';
            }
        });
        dashSidebar.querySelectorAll('.sidebar-nav a').forEach(link => {
            link.addEventListener('click', () => {
                dashSidebar.classList.remove('show-sidebar');
                const icon = dashMenuBtn.querySelector('i');
                if (icon) { icon.classList.remove('fa-times'); icon.classList.add('fa-bars'); }
                document.body.style.overflow = '';
            });
        });
    }
});

// 10. Latest Arrivals Carousel Slider Control
document.addEventListener('DOMContentLoaded', () => {
    const carCarousel = document.getElementById('car-carousel');
    const prevBtn = document.getElementById('car-carousel-prev');
    const nextBtn = document.getElementById('car-carousel-next');
    
    if (carCarousel && prevBtn && nextBtn) {
        nextBtn.addEventListener('click', () => {
            carCarousel.scrollBy({ left: 350, behavior: 'smooth' });
        });
        
        prevBtn.addEventListener('click', () => {
            carCarousel.scrollBy({ left: -350, behavior: 'smooth' });
        });
    }
});



