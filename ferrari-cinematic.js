class FerrariCinematic {
    constructor(canvasId) {
        this.canvas = document.getElementById(canvasId);
        if (!this.canvas) return;
        this.ctx = this.canvas.getContext('2d');
        
        // Image
        this.image = new Image();
        this.imageLoaded = false;
        this.image.onload = () => {
            this.imageLoaded = true;
            this.drawFrame();
        };
        this.image.src = 'images/ferrari_hero.webp'; // Use WebP format as requested

        // State: 'off', 'idle', 'launching', 'accelerating', 'disappeared'
        this.state = 'off';
        
        // Timeline & Physics
        this.time = 0;
        this.lastTime = 0;
        this.scale = 1.0;
        this.shakeX = 0;
        this.shakeY = 0;
        this.speed = 0; // 0 to 1
        this.rpm = 0;
        this.carOpacity = 1.0;

        // Exhaust locations relative to image size (LaFerrari rear exhausts)
        // Expressed as fraction of image dimensions (width, height)
        this.exhausts = [
            { x: 0.44, y: 0.72 }, // Left exhaust
            { x: 0.56, y: 0.72 }  // Right exhaust
        ];
        // Wheel locations for tire smoke
        this.wheels = [
            { x: 0.38, y: 0.78 }, // Left rear wheel
            { x: 0.62, y: 0.78 }  // Right rear wheel
        ];
        // Vanishing point (center of the road horizon)
        this.vanishingPoint = { x: 0.5, y: 0.52 };

        // Particle systems
        this.particles = [];
        this.fogLayers = [];
        this.lightTrails = [];
        this.initFog();

        // Audio Context (Synthesized V12)
        this.audioCtx = null;
        this.engineNodes = null;
        this.isMuted = false;

        // Animation Frame
        this.animFrameId = null;

        // Event listener for resize
        window.addEventListener('resize', () => this.resizeCanvas());
        this.resizeCanvas();
    }

    resizeCanvas() {
        let w = this.canvas.parentElement ? this.canvas.parentElement.clientWidth : 0;
        let h = this.canvas.parentElement ? this.canvas.parentElement.clientHeight : 0;
        
        // Fallback to window dimensions if parent rect is collapsed or has auto height
        if (w === 0) w = window.innerWidth;
        if (h === 0) h = window.innerHeight;
        
        this.canvas.width = w;
        this.canvas.height = h;
        this.drawFrame();
    }

    initFog() {
        this.fogLayers = [];
        for (let i = 0; i < 15; i++) {
            this.fogLayers.push({
                x: Math.random() * 2 - 0.5,
                y: 0.6 + Math.random() * 0.3,
                size: 200 + Math.random() * 200,
                speed: 0.005 + Math.random() * 0.01,
                opacity: 0.05 + Math.random() * 0.08
            });
        }
    }

    initLightTrails() {
        this.lightTrails = [];
        for (let i = 0; i < 30; i++) {
            this.lightTrails.push(this.createLightTrail(true));
        }
    }

    createLightTrail(randomDist = false) {
        const angle = Math.random() * Math.PI * 2;
        const dist = randomDist ? Math.random() : 0.05;
        const speed = 0.02 + Math.random() * 0.03;
        
        // Random neon colors for light trails (street lights, signals, signs)
        const colors = [
            'rgba(255, 50, 50, ',   // Red/taillights
            'rgba(255, 220, 100, ', // Warm yellow streetlights
            'rgba(100, 200, 255, ', // Cool white/cyan highway lights
            'rgba(255, 100, 255, '  // Magenta signs
        ];
        const baseColor = colors[Math.floor(Math.random() * colors.length)];

        return {
            angle: angle,
            dist: dist,
            speed: speed,
            length: 10 + Math.random() * 40,
            width: 1 + Math.random() * 3,
            color: baseColor
        };
    }

    spawnParticle(type, x, y, angle, speed, size, color, life) {
        this.particles.push({
            type,
            x, y,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size,
            color,
            life,
            maxLife: life
        });
    }

    startEngine() {
        if (this.state !== 'off') return;
        this.state = 'idle';
        this.time = 0;
        this.lastTime = performance.now();
        
        this.initAudio();
        if (this.engineNodes) {
            // Engine startup rev
            this.playStartupSound();
        }
        
        // Visual startup animation: rapid camera shake and exhaust puff
        this.shakeCamera(15, 0.9);
        for (let i = 0; i < 20; i++) {
            const angle = Math.PI + (Math.random() - 0.5) * 0.5;
            const speed = 2 + Math.random() * 5;
            this.spawnParticle('smoke', 0.44, 0.72, angle, speed, 20 + Math.random() * 20, 'rgba(150,150,150,0.3)', 30 + Math.random() * 30);
            this.spawnParticle('smoke', 0.56, 0.72, angle, speed, 20 + Math.random() * 20, 'rgba(150,150,150,0.3)', 30 + Math.random() * 30);
        }

        this.animate();
    }

    launch() {
        if (this.state !== 'idle') return;
        this.state = 'launching';
        this.time = 0;
        this.lastTime = performance.now();
        this.initLightTrails();

        // Launch start trigger: screeches and max power V12 sound
        if (this.engineNodes) {
            this.playLaunchSound();
        }

        // Camera punch and massive shake
        this.shakeCamera(25, 0.95);
    }

    shakeCamera(amount, decay) {
        this.shakeAmount = amount;
        this.shakeDecay = decay;
    }

    mute() {
        this.isMuted = true;
        if (this.audioCtx) {
            this.audioCtx.suspend();
        }
    }

    unmute() {
        this.isMuted = false;
        if (this.audioCtx) {
            this.audioCtx.resume();
        } else {
            this.initAudio();
        }
    }

    reset() {
        cancelAnimationFrame(this.animFrameId);
        this.state = 'off';
        this.time = 0;
        this.scale = 1.0;
        this.shakeX = 0;
        this.shakeY = 0;
        this.speed = 0;
        this.rpm = 0;
        this.carOpacity = 1.0;
        this.particles = [];
        this.initFog();
        
        // Stop audio
        if (this.audioCtx) {
            this.audioCtx.close();
            this.audioCtx = null;
            this.engineNodes = null;
        }

        this.drawFrame();
    }

    initAudio() {
        if (this.audioCtx) return;
        try {
            const AudioContextClass = window.AudioContext || window.webkitAudioContext;
            this.audioCtx = new AudioContextClass();
            
            // Main Output Gain
            const mainGain = this.audioCtx.createGain();
            mainGain.gain.setValueAtTime(this.isMuted ? 0 : 0.8, this.audioCtx.currentTime);
            mainGain.connect(this.audioCtx.destination);
            
            // Sub-mix for V12 Engine
            const engineGain = this.audioCtx.createGain();
            engineGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
            engineGain.connect(mainGain);

            // Synthesize V12 Engine (detuned sawtooth oscillators)
            const oscillators = [];
            const oscCount = 6; // V12 pair simulation
            const baseFreq = 40; // Low frequency base for idle

            for (let i = 0; i < oscCount; i++) {
                const osc = this.audioCtx.createOscillator();
                osc.type = 'sawtooth';
                // Detune oscillators to create a thick V12 chorus effect
                osc.frequency.setValueAtTime(baseFreq * (1 + (i % 3) * 0.005 + Math.floor(i / 3) * 0.5), this.audioCtx.currentTime);
                
                const oscGain = this.audioCtx.createGain();
                // Lower gains for higher harmonics
                oscGain.gain.setValueAtTime(0.15 / (1 + i * 0.2), this.audioCtx.currentTime);
                
                osc.connect(oscGain);
                oscGain.connect(engineGain);
                osc.start();
                oscillators.push(osc);
            }

            // Low-pass filter for engine deep growl
            const engineFilter = this.audioCtx.createBiquadFilter();
            engineFilter.type = 'lowpass';
            engineFilter.frequency.setValueAtTime(300, this.audioCtx.currentTime);
            engineFilter.Q.setValueAtTime(2.0, this.audioCtx.currentTime);

            // Distortion for exhaust throatiness
            const distortion = this.audioCtx.createWaveShaper();
            distortion.curve = this.makeDistortionCurve(100);
            distortion.oversample = '4x';

            // Re-route engine gain through filter and distortion
            engineGain.disconnect(mainGain);
            engineGain.connect(distortion);
            distortion.connect(engineFilter);
            engineFilter.connect(mainGain);

            // Turbo Spool (High pitch bandpass filtered white noise)
            const turboNoise = this.createNoiseBufferNode();
            const turboFilter = this.audioCtx.createBiquadFilter();
            turboFilter.type = 'bandpass';
            turboFilter.frequency.setValueAtTime(2000, this.audioCtx.currentTime);
            turboFilter.Q.setValueAtTime(5.0, this.audioCtx.currentTime);
            
            const turboGain = this.audioCtx.createGain();
            turboGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
            
            turboNoise.connect(turboFilter);
            turboFilter.connect(turboGain);
            turboGain.connect(mainGain);
            turboNoise.start();

            // Tire Screech Noise
            const screechNoise = this.createNoiseBufferNode();
            const screechFilter = this.audioCtx.createBiquadFilter();
            screechFilter.type = 'bandpass';
            screechFilter.frequency.setValueAtTime(1200, this.audioCtx.currentTime);
            screechFilter.Q.setValueAtTime(3.0, this.audioCtx.currentTime);
            
            const screechGain = this.audioCtx.createGain();
            screechGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
            
            screechNoise.connect(screechFilter);
            screechFilter.connect(screechGain);
            screechGain.connect(mainGain);
            screechNoise.start();

            // Wind Rush Noise
            const windNoise = this.createNoiseBufferNode();
            const windFilter = this.audioCtx.createBiquadFilter();
            windFilter.type = 'lowpass';
            windFilter.frequency.setValueAtTime(150, this.audioCtx.currentTime);
            
            const windGain = this.audioCtx.createGain();
            windGain.gain.setValueAtTime(0, this.audioCtx.currentTime);
            
            windNoise.connect(windFilter);
            windFilter.connect(windGain);
            windGain.connect(mainGain);
            windNoise.start();

            // Save references for run-time modulation
            this.engineNodes = {
                oscillators,
                engineGain,
                engineFilter,
                turboGain,
                turboFilter,
                screechGain,
                screechFilter,
                windGain,
                mainGain,
                baseFreq
            };
        } catch (e) {
            console.error("Web Audio API not supported or blocked: ", e);
        }
    }

    makeDistortionCurve(amount) {
        const k = typeof amount === 'number' ? amount : 50;
        const n_samples = 44100;
        const curve = new Float32Array(n_samples);
        const deg = Math.PI / 180;
        for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1;
            curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
        }
        return curve;
    }

    createNoiseBufferNode() {
        const bufferSize = 2 * this.audioCtx.sampleRate;
        const noiseBuffer = this.audioCtx.createBuffer(1, bufferSize, this.audioCtx.sampleRate);
        const output = noiseBuffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            output[i] = Math.random() * 2 - 1;
        }
        const whiteNoise = this.audioCtx.createBufferSource();
        whiteNoise.buffer = noiseBuffer;
        whiteNoise.loop = true;
        return whiteNoise;
    }

    playStartupSound() {
        const now = this.audioCtx.currentTime;
        const nodes = this.engineNodes;
        
        // Throttle engine gain
        nodes.engineGain.gain.cancelScheduledValues(now);
        nodes.engineGain.gain.setValueAtTime(0, now);
        nodes.engineGain.gain.linearRampToValueAtTime(0.6, now + 0.1); // Quick roar start
        nodes.engineGain.gain.exponentialRampToValueAtTime(0.25, now + 1.2); // Settle down to idle

        // Rev frequency
        nodes.oscillators.forEach((osc, i) => {
            const harmonic = 1 + (i % 3) * 0.005 + Math.floor(i / 3) * 0.5;
            osc.frequency.cancelScheduledValues(now);
            osc.frequency.setValueAtTime(nodes.baseFreq * harmonic, now);
            // Sudden startup flare up to 2500 RPM (around 120Hz base)
            osc.frequency.exponentialRampToValueAtTime(120 * harmonic, now + 0.15);
            // Decay down to idle RPM (around 45Hz base)
            osc.frequency.exponentialRampToValueAtTime(nodes.baseFreq * harmonic, now + 1.2);
        });

        // Filter frequency modulation
        nodes.engineFilter.frequency.cancelScheduledValues(now);
        nodes.engineFilter.frequency.setValueAtTime(200, now);
        nodes.engineFilter.frequency.exponentialRampToValueAtTime(900, now + 0.15);
        nodes.engineFilter.frequency.exponentialRampToValueAtTime(350, now + 1.2);
    }

    playLaunchSound() {
        const now = this.audioCtx.currentTime;
        const nodes = this.engineNodes;

        // Tire screech duration (1.5 seconds)
        nodes.screechGain.gain.cancelScheduledValues(now);
        nodes.screechGain.gain.setValueAtTime(0, now);
        nodes.screechGain.gain.linearRampToValueAtTime(0.35, now + 0.05); // Rapid scream
        nodes.screechGain.gain.exponentialRampToValueAtTime(0.001, now + 1.5); // Fades out

        nodes.screechFilter.frequency.cancelScheduledValues(now);
        nodes.screechFilter.frequency.setValueAtTime(1000, now);
        nodes.screechFilter.frequency.exponentialRampToValueAtTime(1600, now + 0.5);
        nodes.screechFilter.frequency.linearRampToValueAtTime(1200, now + 1.5);

        // Exhaust cracks and pops (random intervals)
        this.triggerExhaustCrackles(now + 0.05, 12, 0.4);
    }

    triggerExhaustCrackles(startTime, count, duration) {
        for (let i = 0; i < count; i++) {
            const timeOffset = startTime + Math.random() * duration;
            const popOsc = this.audioCtx.createOscillator();
            popOsc.type = 'triangle';
            popOsc.frequency.setValueAtTime(80 + Math.random() * 200, timeOffset);
            
            const popFilter = this.audioCtx.createBiquadFilter();
            popFilter.type = 'bandpass';
            popFilter.frequency.setValueAtTime(180, timeOffset);
            popFilter.Q.setValueAtTime(8.0, timeOffset);

            const popGain = this.audioCtx.createGain();
            popGain.gain.setValueAtTime(0, timeOffset);
            popGain.gain.linearRampToValueAtTime(0.4, timeOffset + 0.002);
            popGain.gain.exponentialRampToValueAtTime(0.001, timeOffset + 0.05);

            popOsc.connect(popFilter);
            popFilter.connect(popGain);
            popGain.connect(this.engineNodes.mainGain);

            popOsc.start(timeOffset);
            popOsc.stop(timeOffset + 0.06);
        }
    }

    updateAudio(dt) {
        if (!this.engineNodes || this.isMuted) return;

        const now = this.audioCtx.currentTime;
        const nodes = this.engineNodes;

        if (this.state === 'idle') {
            // Idle gentle engine purr rumble modulation
            const rumble = Math.sin(performance.now() * 0.03) * 2;
            nodes.oscillators.forEach((osc, i) => {
                const harmonic = 1 + (i % 3) * 0.005 + Math.floor(i / 3) * 0.5;
                osc.frequency.setValueAtTime((nodes.baseFreq + rumble) * harmonic, now);
            });
            nodes.engineGain.gain.setValueAtTime(0.25 + Math.sin(performance.now() * 0.01) * 0.02, now);
            nodes.engineFilter.frequency.setValueAtTime(350 + rumble * 5, now);
        }
        else if (this.state === 'launching' || this.state === 'accelerating') {
            // Detailed V12 gear shifting and Doppler fade sequence over 10 seconds (time: 0 to 10)
            const t = this.time;
            let currentRPM = 1200;
            let throttle = 1.0;
            let isShifting = false;
            let gear = 1;

            // Define gear shifts timeline:
            // Gear 1: 0.0 - 2.0s  (1200 -> 7200 RPM)
            // Shift 1: 2.0 - 2.2s (7200 -> 4800 RPM)
            // Gear 2: 2.2 - 4.5s  (4800 -> 7800 RPM)
            // Shift 2: 4.5 - 4.7s (7800 -> 5200 RPM)
            // Gear 3: 4.7 - 7.5s  (5200 -> 8200 RPM)
            // Shift 3: 7.5 - 7.7s (8200 -> 5600 RPM)
            // Gear 4: 7.7 - 9.0s  (5600 -> 8500 RPM)
            // Disappearing / Doppler fade: 9.0 - 10.0s (8500 -> 6000 RPM, fading out)

            if (t < 2.0) {
                // Gear 1
                const progress = t / 2.0;
                currentRPM = 1200 + progress * 6000;
                gear = 1;
            } 
            else if (t < 2.2) {
                // Shift 1
                isShifting = true;
                const progress = (t - 2.0) / 0.2;
                currentRPM = 7200 - progress * 2400; // Drops to 4800
                throttle = 0.1;
                gear = 1;
            } 
            else if (t < 4.5) {
                // Gear 2
                const progress = (t - 2.2) / 2.3;
                currentRPM = 4800 + progress * 3000;
                gear = 2;
            } 
            else if (t < 4.7) {
                // Shift 2
                isShifting = true;
                const progress = (t - 4.5) / 0.2;
                currentRPM = 7800 - progress * 2600; // Drops to 5200
                throttle = 0.1;
                gear = 2;
            } 
            else if (t < 7.5) {
                // Gear 3
                const progress = (t - 4.7) / 2.8;
                currentRPM = 5200 + progress * 3000;
                gear = 3;
            } 
            else if (t < 7.7) {
                // Shift 3
                isShifting = true;
                const progress = (t - 7.5) / 0.2;
                currentRPM = 8200 - progress * 2600; // Drops to 5600
                throttle = 0.1;
                gear = 3;
            } 
            else if (t < 9.0) {
                // Gear 4
                const progress = (t - 7.7) / 1.3;
                currentRPM = 5600 + progress * 2900;
                gear = 4;
            } 
            else {
                // Disappearing: Doppler effect!
                const progress = Math.min(1.0, (t - 9.0) / 1.0);
                // Pitch drops because of Doppler effect as car moves away rapidly
                currentRPM = 8500 - progress * 3500; // Drop to 5000
                throttle = 1.0;
                gear = 4;
            }

            // Play exhaust crackles right at the gear shift trigger times
            if (isShifting && !this.wasShifting) {
                this.triggerExhaustCrackles(now, 6, 0.15);
            }
            this.wasShifting = isShifting;

            // Map RPM to base oscillator frequency
            // Normal baseFreq represents 800 RPM.
            // 8000 RPM baseFreq scales linearly
            const engineFreq = (currentRPM / 800) * nodes.baseFreq;

            // Apply pitch to oscillators
            nodes.oscillators.forEach((osc, i) => {
                const harmonic = 1 + (i % 3) * 0.005 + Math.floor(i / 3) * 0.5;
                osc.frequency.setValueAtTime(engineFreq * harmonic, now);
            });

            // Engine loudness scales with throttle and RPM
            let engineLoudness = (0.3 + (currentRPM / 8500) * 0.5) * throttle;
            
            // Doppler volume fade as car recedes
            if (t >= 9.0) {
                const fadeProgress = Math.min(1.0, (t - 9.0) / 1.0);
                // Exponential-like volume fade
                engineLoudness *= Math.pow(1 - fadeProgress, 2.5);
            }

            nodes.engineGain.gain.setValueAtTime(engineLoudness, now);

            // Open up the engine filter to make V12 sound scream at high RPM
            const filterCutoff = 350 + (currentRPM / 8500) * 1600;
            nodes.engineFilter.frequency.setValueAtTime(filterCutoff, now);

            // Turbo Spool sound (whine) increases pitch and volume with RPM
            const turboFreq = 1800 + (currentRPM / 8500) * 6000;
            nodes.turboFilter.frequency.setValueAtTime(turboFreq, now);

            let turboVolume = (currentRPM / 8500) * 0.18 * throttle;
            if (t >= 9.0) {
                const fadeProgress = Math.min(1.0, (t - 9.0) / 1.0);
                turboVolume *= Math.pow(1 - fadeProgress, 3);
            }
            nodes.turboGain.gain.setValueAtTime(turboVolume, now);

            // Wind Rush sound increases with car speed
            let windVolume = this.speed * 0.35;
            if (t >= 9.0) {
                const fadeProgress = Math.min(1.0, (t - 9.0) / 1.0);
                windVolume *= (1 - fadeProgress);
            }
            nodes.windGain.gain.setValueAtTime(windVolume, now);
        }
    }

    animate() {
        const now = performance.now();
        const dt = (now - this.lastTime) / 1000;
        this.lastTime = now;

        if (this.state !== 'off') {
            this.update(dt);
            this.draw();
            this.animFrameId = requestAnimationFrame(() => this.animate());
        }
    }

    update(dt) {
        this.time += dt;

        // Camera Shake decay logic
        if (this.shakeAmount > 0) {
            this.shakeX = (Math.random() - 0.5) * this.shakeAmount;
            this.shakeY = (Math.random() - 0.5) * this.shakeAmount;
            this.shakeAmount *= this.shakeDecay;
            if (this.shakeAmount < 0.2) {
                this.shakeAmount = 0;
                this.shakeX = 0;
                this.shakeY = 0;
            }
        } else if (this.state === 'idle') {
            // Idle camera stabilization drift
            this.shakeX = Math.sin(performance.now() * 0.003) * 1.5;
            this.shakeY = Math.cos(performance.now() * 0.002) * 1.0;
        }

        // Particle updates
        this.particles.forEach((p, idx) => {
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt * 60; // Scale decay rate to 60fps frame count
            
            // Custom size expansion for smoke
            if (p.type === 'smoke') {
                p.size += 0.8;
                p.vy -= 0.1 * dt; // Smoke rises slowly
            }
            
            if (p.life <= 0) {
                this.particles.splice(idx, 1);
            }
        });

        // Fog drifting
        this.fogLayers.forEach(f => {
            f.x += f.speed * dt;
            if (f.x > 1.2) {
                f.x = -0.3;
            }
        });

        // Mute state audio updates
        this.updateAudio(dt);

        // State Machine logic
        if (this.state === 'launching') {
            // Sit still for 1 second, then transition to accelerating
            if (this.time >= 1.0) {
                this.state = 'accelerating';
                this.time = 0.0; // Reset time for acceleration tracking
                this.shakeCamera(20, 0.96); // Launch jolt shake
            }
            
            // Pre-launch tyre smoke leak & exhaust flames starting to flicker
            const launchProgress = this.time / 1.0;
            this.speed = 0;
            this.scale = 1.0;

            // Spawn pre-launch exhaust flames & sparks (revving high at line)
            this.exhausts.forEach(ex => {
                for (let i = 0; i < 3; i++) {
                    const angle = Math.PI + (Math.random() - 0.5) * 0.3;
                    const speed = 6 + Math.random() * 8;
                    const size = 6 + Math.random() * 8;
                    this.spawnParticle('flame', ex.x, ex.y, angle, speed, size, 'rgba(255, 60, 20, 0.9)', 8 + Math.random() * 8);
                }
            });
        }
        else if (this.state === 'accelerating') {
            // Speed ramps from slow motion to extreme high speed over 8 seconds
            // Map acceleration curve
            const t = this.time;
            
            if (t < 8.0) {
                // Smooth acceleration curve (cubic ease in)
                this.speed = Math.pow(t / 8.0, 2.5);
                
                // Track scales down (car pulls ahead into distance)
                // Scales from 1.0 down to 0.15 over the acceleration phase
                this.scale = 1.0 - this.speed * 0.85;
                this.carOpacity = 1.0;
            } else if (t < 9.0) {
                // High speed tracking phase
                this.speed = 1.0;
                this.scale = 0.15;
                this.carOpacity = 1.0;
            } else if (t < 10.0) {
                // Disappearing launch!
                this.state = 'disappeared';
                this.time = 9.0; // Freeze state at 9
            }

            // Particle Emission during acceleration
            // Sparks from launch
            if (t < 3.0) {
                const sparkCount = Math.floor(10 * (1.0 - t/3.0));
                for (let i = 0; i < sparkCount; i++) {
                    const x = 0.45 + Math.random() * 0.1;
                    const y = 0.77;
                    const angle = Math.PI + (Math.random() - 0.5) * 0.25;
                    const speed = 15 + Math.random() * 25;
                    this.spawnParticle('spark', x, y, angle, speed, 1.5 + Math.random() * 2, 'rgba(255, 180, 50, 0.95)', 10 + Math.random() * 15);
                }
            }

            // Tire smoke at launch
            if (t < 2.5) {
                const smokeDensity = Math.floor(12 * (1.0 - t/2.5));
                this.wheels.forEach(wh => {
                    for (let i = 0; i < smokeDensity; i++) {
                        const angle = Math.PI + (Math.random() - 0.5) * 0.8;
                        const speed = 2 + Math.random() * 6;
                        this.spawnParticle('smoke', wh.x, wh.y, angle, speed, 25 + Math.random() * 30, 'rgba(220,220,220,0.25)', 40 + Math.random() * 50);
                    }
                });
            }

            // Continuous exhaust flame bursts (grow longer under full throttle)
            const flameLengthScale = 1.0 + this.speed * 1.5;
            this.exhausts.forEach(ex => {
                // Re-calculate exhaust position based on current scale relative to vanishing point
                const mappedEx = this.mapCoordsToScale(ex.x, ex.y);
                const count = 3 + Math.floor(this.speed * 5);
                for (let i = 0; i < count; i++) {
                    const angle = Math.PI + (Math.random() - 0.5) * 0.2;
                    const speed = (8 + Math.random() * 12) * flameLengthScale;
                    const size = (8 + Math.random() * 8) * this.scale;
                    
                    // Colors change to blue/hot white core under full throttle
                    const color = this.speed > 0.65 ? 'rgba(100, 200, 255, 0.9)' : 'rgba(255, 80, 20, 0.9)';
                    this.spawnParticle('flame', mappedEx.x, mappedEx.y, angle, speed, size, color, 6 + Math.random() * 8);
                    
                    // Outer red/orange flames envelope
                    if (Math.random() > 0.4) {
                        this.spawnParticle('flame', mappedEx.x, mappedEx.y, angle, speed * 0.8, size * 1.2, 'rgba(255, 40, 0, 0.6)', 10 + Math.random() * 10);
                    }
                }
            });

            // Update Light Trails
            this.lightTrails.forEach((lt, idx) => {
                lt.dist += lt.speed * this.speed * 0.65;
                if (lt.dist > 1.2) {
                    this.lightTrails[idx] = this.createLightTrail(false);
                }
            });
        }
        else if (this.state === 'disappeared') {
            const disappearTime = this.time - 9.0; // Duration: 0.0 to 1.0s
            this.speed = 1.0;
            
            // Rapid zoom off
            this.scale = Math.max(0, 0.15 - (disappearTime / 1.0) * 0.15);
            this.carOpacity = Math.max(0, 1.0 - (disappearTime / 0.8));

            // Small glowing trail fade
            if (this.scale > 0.01) {
                const mappedEx = this.mapCoordsToScale(this.vanishingPoint.x, this.vanishingPoint.y);
                if (Math.random() > 0.3) {
                    this.spawnParticle('flame', mappedEx.x, mappedEx.y, Math.PI, 1, 3, 'rgba(255,0,0,0.5)', 5);
                }
            }

            // Light trails fly past insanely fast
            this.lightTrails.forEach((lt, idx) => {
                lt.dist += lt.speed * 1.8 * dt;
                if (lt.dist > 1.2) {
                    this.lightTrails[idx] = this.createLightTrail(false);
                }
            });

            if (this.time >= 10.0) {
                this.state = 'finished';
                cancelAnimationFrame(this.animFrameId);
                // Dispatch event to show the replay HUD button
                document.dispatchEvent(new CustomEvent('ferrari-finished'));
            }
        }
    }

    mapCoordsToScale(x, y) {
        // Linearly interpolates coordinates towards the vanishing point based on scale
        // x, y are values from 0 to 1 (fraction of canvas)
        const dx = x - this.vanishingPoint.x;
        const dy = y - this.vanishingPoint.y;
        
        return {
            x: this.vanishingPoint.x + dx * this.scale,
            y: this.vanishingPoint.y + dy * this.scale
        };
    }

    drawFrame() {
        if (!this.imageLoaded) {
            // Draw dark background fallback
            this.ctx.fillStyle = '#0a0a0a';
            this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
            return;
        }

        const cw = this.canvas.width;
        const ch = this.canvas.height;

        this.ctx.clearRect(0, 0, cw, ch);

        // Aspect ratio correct calculation
        const imgRatio = this.image.naturalWidth / this.image.naturalHeight;
        const canvasRatio = cw / ch;
        let drawWidth, drawHeight, offsetX, offsetY;

        if (canvasRatio > imgRatio) {
            drawWidth = cw;
            drawHeight = cw / imgRatio;
            offsetX = 0;
            offsetY = (ch - drawHeight) / 2;
        } else {
            drawWidth = ch * imgRatio;
            drawHeight = ch;
            offsetX = (cw - drawWidth) / 2;
            offsetY = 0;
        }

        // Apply camera shake translation
        this.ctx.save();
        this.ctx.translate(this.shakeX, this.shakeY);

        // 1. Draw Background Motion Blur Layer
        if (this.speed > 0.05) {
            // Radial motion blur: Draw background scaling outwards centered at vanishing point
            const vpX = offsetX + drawWidth * this.vanishingPoint.x;
            const vpY = offsetY + drawHeight * this.vanishingPoint.y;
            const blurLayers = Math.min(10, Math.floor(5 + this.speed * 8));

            this.ctx.globalAlpha = 0.12 / blurLayers;
            for (let i = 1; i <= blurLayers; i++) {
                const blurScale = 1.0 + (i / blurLayers) * this.speed * 0.12;
                this.ctx.save();
                this.ctx.translate(vpX, vpY);
                this.ctx.scale(blurScale, blurScale);
                this.ctx.translate(-vpX, -vpY);
                this.ctx.drawImage(this.image, offsetX, offsetY, drawWidth, drawHeight);
                this.ctx.restore();
            }
            this.ctx.globalAlpha = 1.0;
        }

        // 2. Draw Main Base Image
        // If accelerating, the car scales down towards the vanishing point.
        // We draw the base image scaled down.
        const vpRealX = offsetX + drawWidth * this.vanishingPoint.x;
        const vpRealY = offsetY + drawHeight * this.vanishingPoint.y;

        this.ctx.save();
        this.ctx.translate(vpRealX, vpRealY);
        this.ctx.scale(this.scale, this.scale);
        this.ctx.translate(-vpRealX, -vpRealY);
        
        this.ctx.globalAlpha = this.carOpacity;
        this.ctx.drawImage(this.image, offsetX, offsetY, drawWidth, drawHeight);
        this.ctx.restore();
        this.ctx.globalAlpha = 1.0;

        // 3. Draw Wet Road Reflection Ripples
        // The bottom portion of the image is the wet road. We apply a ripple displacement effect.
        if (this.state === 'idle') {
            this.ctx.save();
            const roadTop = offsetY + drawHeight * 0.65;
            const roadHeight = drawHeight * 0.35;
            
            // Draw a subtle moving horizontal sin wave offset on the road reflections
            const rippleAmp = 1.2;
            const rippleFreq = 0.04;
            const rippleTime = performance.now() * 0.008;

            this.ctx.beginPath();
            this.ctx.rect(0, roadTop, cw, roadHeight);
            this.ctx.clip();

            try {
                for (let y = roadTop; y < roadTop + roadHeight; y += 4) {
                    const shift = Math.sin(y * rippleFreq + rippleTime) * rippleAmp;
                    this.ctx.drawImage(
                        this.canvas, 
                        0, y, cw, 4, 
                        shift, y, cw, 4
                    );
                }
            } catch (err) {
                // Fallback: if browser throws security/argument exception drawing canvas to itself,
                // we draw the static image on the road portion to hide any empty space.
                this.ctx.drawImage(this.image, offsetX, offsetY, drawWidth, drawHeight);
            }
            this.ctx.restore();
        }

        // 4. Draw Light Trails (overlay on background, behind particles)
        if (this.speed > 0.02) {
            const vpRealX = offsetX + drawWidth * this.vanishingPoint.x;
            const vpRealY = offsetY + drawHeight * this.vanishingPoint.y;
            
            // Maximum distance radius to outer screen boundary
            const maxRadius = Math.max(cw, ch) * 0.95;
            
            this.lightTrails.forEach(lt => {
                const startR = lt.dist * maxRadius;
                const endR = (lt.dist - (0.01 + this.speed * 0.08)) * maxRadius; // length grows with speed
                
                const sx = vpRealX + Math.cos(lt.angle) * startR;
                const sy = vpRealY + Math.sin(lt.angle) * startR;
                const ex = vpRealX + Math.cos(lt.angle) * endR;
                const ey = vpRealY + Math.sin(lt.angle) * endR;
                
                // Opacity fades out as trails reach the screen edges
                const alpha = Math.max(0, Math.min(0.65, (1.0 - lt.dist) * 1.5)) * this.speed;

                this.ctx.save();
                this.ctx.beginPath();
                this.ctx.moveTo(sx, sy);
                this.ctx.lineTo(ex, ey);
                this.ctx.strokeStyle = lt.color + alpha + ')';
                this.ctx.lineWidth = lt.width * (1.0 + this.speed * 2.0); // thicken trails at speed
                this.ctx.lineCap = 'round';
                
                // Sparkle glow effect
                this.ctx.shadowBlur = 10;
                this.ctx.shadowColor = lt.color.replace('rgba', 'rgb').split(',').slice(0,3).join(',') + ')';
                this.ctx.stroke();
                this.ctx.restore();
            });
        }

        // 5. Draw Particles (Fog, Exhaust Flames, Smoke, Sparks)
        this.ctx.save();
        
        // Custom blending for flames and sparks (additive)
        this.particles.forEach(p => {
            const px = offsetX + drawWidth * p.x;
            const py = offsetY + drawHeight * p.y;
            const alpha = p.life / p.maxLife;

            if (p.type === 'flame') {
                this.ctx.globalCompositeOperation = 'screen';
                const grad = this.ctx.createRadialGradient(px, py, 0, px, py, p.size);
                
                // Color ramp: hot white center -> orange -> red outer glow
                if (p.color.includes('rgba(100, 200, 255')) {
                    // Full throttle rocket blue flame
                    grad.addColorStop(0, 'rgba(255, 255, 255, ' + alpha + ')');
                    grad.addColorStop(0.3, 'rgba(100, 200, 255, ' + alpha * 0.9 + ')');
                    grad.addColorStop(1, 'rgba(0, 0, 255, 0)');
                } else {
                    // Normal red/orange flame burst
                    grad.addColorStop(0, 'rgba(255, 255, 200, ' + alpha + ')');
                    grad.addColorStop(0.2, 'rgba(255, 120, 20, ' + alpha * 0.8 + ')');
                    grad.addColorStop(0.6, 'rgba(230, 20, 0, ' + alpha * 0.4 + ')');
                    grad.addColorStop(1, 'rgba(150, 0, 0, 0)');
                }

                this.ctx.fillStyle = grad;
                this.ctx.beginPath();
                this.ctx.arc(px, py, p.size * 2, 0, Math.PI * 2);
                this.ctx.fill();
            }
            else if (p.type === 'spark') {
                this.ctx.globalCompositeOperation = 'screen';
                this.ctx.strokeStyle = p.color;
                this.ctx.lineWidth = p.size;
                this.ctx.beginPath();
                this.ctx.moveTo(px, py);
                // Draw as a short trailing line
                this.ctx.lineTo(px - p.vx * 0.05, py - p.vy * 0.05);
                this.ctx.stroke();
            }
            else if (p.type === 'smoke') {
                this.ctx.globalCompositeOperation = 'source-over';
                const grad = this.ctx.createRadialGradient(px, py, 0, px, py, p.size);
                const colorStr = p.color.substring(0, p.color.lastIndexOf(',')) + ', ' + (alpha * 0.15) + ')';
                
                grad.addColorStop(0, colorStr);
                grad.addColorStop(0.5, p.color.substring(0, p.color.lastIndexOf(',')) + ', ' + (alpha * 0.05) + ')');
                grad.addColorStop(1, 'rgba(100,100,100,0)');

                this.ctx.fillStyle = grad;
                this.ctx.beginPath();
                this.ctx.arc(px, py, p.size, 0, Math.PI * 2);
                this.ctx.fill();
            }
        });
        this.ctx.restore();

        // 6. Draw Volumetric Fog
        this.ctx.save();
        this.ctx.globalCompositeOperation = 'source-over';
        this.fogLayers.forEach(f => {
            const fx = offsetX + drawWidth * f.x;
            const fy = offsetY + drawHeight * f.y;
            
            const grad = this.ctx.createRadialGradient(fx, fy, 0, fx, fy, f.size);
            grad.addColorStop(0, 'rgba(140, 150, 160, ' + f.opacity + ')');
            grad.addColorStop(0.6, 'rgba(100, 110, 120, ' + f.opacity * 0.3 + ')');
            grad.addColorStop(1, 'rgba(100, 100, 100, 0)');
            
            this.ctx.fillStyle = grad;
            this.ctx.beginPath();
            this.ctx.arc(fx, fy, f.size, 0, Math.PI * 2);
            this.ctx.fill();
        });
        this.ctx.restore();

        // Camera recovery
        this.ctx.restore();
    }

    draw() {
        this.drawFrame();
    }
}
