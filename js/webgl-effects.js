// WebGL Post-Processing and Special Effects Engine
// For Ragnarok-Style Leveling Simulator 2D Enhancements

class WebGLEffects {
    constructor() {
        this.gl = null;
        this.canvas = null;
        this.offscreenCanvas = null;
        this.texture = null;

        // Settings / Feature flags (controlled via UI)
        this.isEnabled = true;
        this.isCrtEnabled = true;
        this.isBloomEnabled = true;
        this.isWeatherEnabled = true;
        this.isAuraEnabled = true;
        this.isShockwaveEnabled = true;

        // Shockwave state
        this.shockwaveActive = false;
        this.shockwaveCenter = [0.5, 0.5]; // UV space
        this.shockwaveRadius = 0.0;
        this.shockwaveMaxRadius = 0.35;
        this.shockwaveSpeed = 0.8; // Radius per second

        // Shader programs
        this.mainProgram = null;
        this.particleProgram = null;

        // Buffers
        this.quadBuffer = null;
        this.particleBuffer = null;

        // Weather particles state
        this.particles = [];
        this.maxParticles = 120;
        
        // Aura states
        this.auras = []; // [{x, y, radius, color, isBoss}]
    }

    init(canvas, offscreenCanvas) {
        this.canvas = canvas;
        this.offscreenCanvas = offscreenCanvas;

        // Disable WebGL entirely if running locally via file:// to prevent tainted canvas SecurityError
        if (window.location.protocol === 'file:') {
            console.warn("Local file:// protocol detected. Disabling WebGL to prevent tainted canvas SecurityError.");
            this.isEnabled = false;
            return false;
        }

        // Try getting WebGL context
        const options = { alpha: false, depth: false, antialias: false, premultipliedAlpha: false };
        this.gl = canvas.getContext('webgl', options) || canvas.getContext('experimental-webgl', options);

        if (!this.gl) {
            console.warn("WebGL not supported by this browser. Falling back to default Canvas 2D presentation.");
            this.isEnabled = false;
            return false;
        }

        const gl = this.gl;

        // Create main shaders
        this.mainProgram = this._createShaderProgram(
            this._getVertexShaderSource(),
            this._getFragmentShaderSource()
        );

        if (!this.mainProgram) {
            console.error("Failed to compile WebGL shaders. Falling back to default Canvas 2D presentation.");
            this.isEnabled = false;
            return false;
        }

        // Create particle shaders
        this.particleProgram = this._createShaderProgram(
            this._getParticleVertexShader(),
            this._getParticleFragmentShader()
        );

        // Setup full-screen quad geometry
        const vertices = new Float32Array([
            -1.0, -1.0,
             1.0, -1.0,
            -1.0,  1.0,
            -1.0,  1.0,
             1.0, -1.0,
             1.0,  1.0
        ]);
        this.quadBuffer = gl.createBuffer();
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW);

        // Setup texture
        this.texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

        // Setup particle buffer
        this.particleBuffer = gl.createBuffer();

        // Enable basic blending
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);

        return true;
    }

    // Trigger critical hit shockwave at coordinates (world coordinates translate to canvas coordinates)
    triggerShockwave(canvasX, canvasY) {
        if (!this.isShockwaveEnabled || !this.isEnabled || !this.gl) return;
        
        // Translate canvas pixels to shader UV coordinates [0..1]
        this.shockwaveCenter[0] = canvasX / this.canvas.width;
        this.shockwaveCenter[1] = 1.0 - (canvasY / this.canvas.height);
        this.shockwaveRadius = 0.0;
        this.shockwaveActive = true;
    }

    // Update simulation elements based on Delta Time (dt)
    update(dt, currentMapName) {
        if (!this.isEnabled || !this.gl) return;

        // 1. Advance Shockwave ripple radius
        if (this.shockwaveActive) {
            this.shockwaveRadius += this.shockwaveSpeed * dt;
            if (this.shockwaveRadius > this.shockwaveMaxRadius) {
                this.shockwaveActive = false;
            }
        }

        // 2. Manage and update weather particles
        if (this.isWeatherEnabled) {
            this._updateWeatherParticles(dt, currentMapName);
        } else {
            this.particles = [];
        }
    }

    // Clear active dynamic frame-based auras
    clearAuras() {
        this.auras = [];
    }

    // Register an aura to be drawn below character or mob
    addAura(x, y, radius, color, isBoss = false) {
        if (!this.isAuraEnabled || !this.isEnabled) return;
        this.auras.push({ x, y, radius, color, isBoss });
    }

    // Render WebGL elements to screen
    render(currentMapName, cameraX, cameraY, cameraZoom = 1.0) {
        if (!this.isEnabled || !this.gl) {
            // WebGL fallback presentation: simply copy offscreen 2D canvas to the visible screen canvas
            const ctx2d = this.canvas.getContext('2d');
            if (ctx2d) {
                ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);
                ctx2d.drawImage(this.offscreenCanvas, 0, 0);
            }
            return;
        }

        const gl = this.gl;

        // Resize viewport to match display dimensions
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.clearColor(0.0, 0.0, 0.0, 1.0);
        gl.clear(gl.COLOR_BUFFER_BIT);

        // Upload offscreen 2D canvas contents as a WebGL texture
        try {
            gl.bindTexture(gl.TEXTURE_2D, this.texture);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, this.offscreenCanvas);
        } catch (e) {
            // Graceful fallback if the canvas is tainted (common when running locally via file://)
            this.isEnabled = false;
            const ctx2d = this.canvas.getContext('2d');
            if (ctx2d) {
                ctx2d.clearRect(0, 0, this.canvas.width, this.canvas.height);
                ctx2d.drawImage(this.offscreenCanvas, 0, 0);
            }
            return;
        }

        // Map atmospheric tint vector: [R, G, B, Intensity]
        let tint = [1.0, 1.0, 1.0, 0.0];
        if (currentMapName === 'Grass Forest') {
            tint = [0.9, 1.0, 0.9, 0.06]; // Warm soft forest green
        } else if (currentMapName === 'Sea Map') {
            tint = [0.75, 0.9, 1.0, 0.12]; // Ocean water cyan-blue
        } else if (currentMapName === 'Vulcan Map') {
            tint = [1.0, 0.55, 0.35, 0.18]; // Fiery amber-orange
        } else if (currentMapName === 'Sky Map') {
            tint = [0.95, 0.95, 1.0, 0.08]; // Celestial bright cyan-white
        }

        // Draw main quad with post-processing shaders
        gl.useProgram(this.mainProgram);

        // Set uniforms
        gl.uniform1i(gl.getUniformLocation(this.mainProgram, "uTexture"), 0);
        gl.uniform2f(gl.getUniformLocation(this.mainProgram, "uResolution"), this.canvas.width, this.canvas.height);
        gl.uniform4f(gl.getUniformLocation(this.mainProgram, "uTint"), tint[0], tint[1], tint[2], tint[3]);
        gl.uniform1i(gl.getUniformLocation(this.mainProgram, "uCrtEnabled"), this.isCrtEnabled ? 1 : 0);
        gl.uniform1i(gl.getUniformLocation(this.mainProgram, "uBloomEnabled"), this.isBloomEnabled ? 1 : 0);
        
        // Shockwave uniforms
        gl.uniform1i(gl.getUniformLocation(this.mainProgram, "uShockwaveActive"), this.shockwaveActive ? 1 : 0);
        gl.uniform2f(gl.getUniformLocation(this.mainProgram, "uShockwaveCenter"), this.shockwaveCenter[0], this.shockwaveCenter[1]);
        gl.uniform1f(gl.getUniformLocation(this.mainProgram, "uShockwaveRadius"), this.shockwaveRadius);

        // Setup vertex attribute pointer
        const positionLocation = gl.getAttribLocation(this.mainProgram, "position");
        gl.enableVertexAttribArray(positionLocation);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.quadBuffer);
        gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

        // Draw full screen quad
        gl.drawArrays(gl.TRIANGLES, 0, 6);

        // 3. Render Auras (rendered under monsters or as dynamic visual overlays)
        if (this.isAuraEnabled && this.auras.length > 0) {
            this._renderAuras(cameraX, cameraY, cameraZoom);
        }

        // 4. Render Weather Particles directly on top in WebGL
        if (this.isWeatherEnabled && this.particles.length > 0) {
            this._renderWeatherParticles(cameraX, cameraY);
        }
    }

    // Update weather particle simulations based on active map
    _updateWeatherParticles(dt, mapName) {
        // Spawn rate control
        if (this.particles.length < this.maxParticles && Math.random() < 0.3) {
            const pType = this._getParticleTypeForMap(mapName);
            if (pType) {
                this.particles.push(this._createWeatherParticle(pType));
            }
        }

        // Update positions & remove aged out particles
        const screenW = this.canvas.width;
        const screenH = this.canvas.height;

        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            
            // Apply wind forces / velocities
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.life -= dt;

            // Extra visual mechanics
            if (p.type === 'ember') {
                // Embers drift upward and sway sideways
                p.vx += Math.sin(p.life * 4.0) * 12.0 * dt;
                p.size = Math.max(1, p.size - dt * 2);
            } else if (p.type === 'bubble') {
                // Bubbles wobble as they float upward
                p.vx = Math.sin(p.life * 3.0) * 20.0;
            } else if (p.type === 'leaf') {
                // Leaves fall and spin back and forth
                p.vx = p.baseWindX + Math.sin(p.life * 2.0) * 45.0;
            }

            // Boundary removal or life exhaustion
            const padding = 50;
            if (p.life <= 0 || 
                p.x < -padding || p.x > screenW + padding || 
                p.y < -padding || p.y > screenH + padding) {
                this.particles.splice(i, 1);
            }
        }
    }

    _getParticleTypeForMap(mapName) {
        if (mapName === 'Grass Forest') return 'leaf';
        if (mapName === 'Sea Map') return 'bubble';
        if (mapName === 'Vulcan Map') return 'ember';
        if (mapName === 'Sky Map') return 'stardust';
        return null;
    }

    _createWeatherParticle(type) {
        const screenW = this.canvas.width;
        const screenH = this.canvas.height;
        let x = 0, y = 0, vx = 0, vy = 0, size = 4, life = 5.0, color = [1.0, 1.0, 1.0, 1.0];

        if (type === 'leaf') {
            x = Math.random() * screenW;
            y = -10;
            vx = -30 - Math.random() * 50;
            vy = 50 + Math.random() * 60;
            size = 6 + Math.random() * 8;
            life = 8.0 + Math.random() * 4.0;
            const g = 0.5 + Math.random() * 0.4;
            color = [0.1 + Math.random() * 0.2, g, 0.1, 0.65];
            return { type, x, y, vx, vy, baseWindX: vx, size, life, maxLife: life, color };
        } else if (type === 'bubble') {
            x = Math.random() * screenW;
            y = screenH + 10;
            vx = (Math.random() - 0.5) * 15;
            vy = -40 - Math.random() * 60;
            size = 3 + Math.random() * 7;
            life = 7.0 + Math.random() * 3.0;
            color = [0.55, 0.85, 1.0, 0.45];
            return { type, x, y, vx, vy, size, life, maxLife: life, color };
        } else if (type === 'ember') {
            x = Math.random() * screenW;
            y = screenH + 10;
            vx = (Math.random() - 0.5) * 40;
            vy = -80 - Math.random() * 100;
            size = 3 + Math.random() * 5;
            life = 3.0 + Math.random() * 2.5;
            color = [1.0, 0.3 + Math.random() * 0.5, 0.0, 0.85];
            return { type, x, y, vx, vy, size, life, maxLife: life, color };
        } else if (type === 'stardust') {
            x = Math.random() * screenW;
            y = Math.random() * (screenH * 0.5);
            vx = (Math.random() - 0.5) * 10;
            vy = 15 + Math.random() * 25;
            size = 2 + Math.random() * 4;
            life = 4.0 + Math.random() * 4.0;
            color = [0.95, 0.95, 1.0, 0.7];
            return { type, x, y, vx, vy, size, life, maxLife: life, color };
        }
    }

    _renderAuras(cameraX, cameraY, cameraZoom = 1.0) {
        const gl = this.gl;
        gl.useProgram(this.particleProgram);

        const aData = [];
        const screenW = this.canvas.width;
        const screenH = this.canvas.height;

        for (const aura of this.auras) {
            const screenX = (aura.x - cameraX - screenW / 2) * cameraZoom + screenW / 2;
            const screenY = (aura.y - cameraY - screenH / 2) * cameraZoom + screenH / 2;

            if (screenX >= -100 && screenX <= screenW + 100 && screenY >= -100 && screenY <= screenH + 100) {
                const ndcX = (screenX / screenW) * 2.0 - 1.0;
                const ndcY = (1.0 - (screenY / screenH)) * 2.0 - 1.0;

                const pulse = 1.0 + Math.sin(Date.now() / 200.0) * (aura.isBoss ? 0.15 : 0.08);
                const scaleRadius = aura.radius * cameraZoom;
                const sizeNDC = (scaleRadius * 2.0 * pulse) / Math.max(screenW, screenH);
                
                const color = aura.color;
                aData.push(ndcX, ndcY, scaleRadius * pulse, color[0], color[1], color[2], color[3] * 0.45);
            }
        }

        if (aData.length === 0) return;

        gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(aData), gl.DYNAMIC_DRAW);

        const stride = 7 * 4;
        const posLoc = gl.getAttribLocation(this.particleProgram, "position");
        const sizeLoc = gl.getAttribLocation(this.particleProgram, "size");
        const colorLoc = gl.getAttribLocation(this.particleProgram, "color");

        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, stride, 0);

        gl.enableVertexAttribArray(sizeLoc);
        gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, stride, 2 * 4);

        gl.enableVertexAttribArray(colorLoc);
        gl.vertexAttribPointer(colorLoc, 4, gl.FLOAT, false, stride, 3 * 4);

        gl.drawArrays(gl.POINTS, 0, aData.length / 7);
    }

    _renderWeatherParticles(cameraX, cameraY) {
        const gl = this.gl;
        gl.useProgram(this.particleProgram);

        const pData = [];
        const screenW = this.canvas.width;
        const screenH = this.canvas.height;

        for (const p of this.particles) {
            const ndcX = (p.x / screenW) * 2.0 - 1.0;
            const ndcY = (1.0 - (p.y / screenH)) * 2.0 - 1.0;
            
            let alpha = p.color[3];
            const ratio = p.life / p.maxLife;
            if (ratio < 0.2) {
                alpha *= (ratio / 0.2);
            }

            pData.push(ndcX, ndcY, p.size, p.color[0], p.color[1], p.color[2], alpha);
        }

        if (pData.length === 0) return;

        gl.bindBuffer(gl.ARRAY_BUFFER, this.particleBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(pData), gl.DYNAMIC_DRAW);

        const stride = 7 * 4;
        const posLoc = gl.getAttribLocation(this.particleProgram, "position");
        const sizeLoc = gl.getAttribLocation(this.particleProgram, "size");
        const colorLoc = gl.getAttribLocation(this.particleProgram, "color");

        gl.enableVertexAttribArray(posLoc);
        gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, stride, 0);

        gl.enableVertexAttribArray(sizeLoc);
        gl.vertexAttribPointer(sizeLoc, 1, gl.FLOAT, false, stride, 2 * 4);

        gl.enableVertexAttribArray(colorLoc);
        gl.vertexAttribPointer(colorLoc, 4, gl.FLOAT, false, stride, 3 * 4);

        gl.drawArrays(gl.POINTS, 0, pData.length / 7);
    }

    _createShaderProgram(vsSource, fsSource) {
        const gl = this.gl;
        const vs = gl.createShader(gl.VERTEX_SHADER);
        gl.shaderSource(vs, vsSource);
        gl.compileShader(vs);
        if (!gl.getShaderParameter(vs, gl.COMPILE_STATUS)) {
            console.error("Vertex Shader compiler error:", gl.getShaderInfoLog(vs));
            return null;
        }

        const fs = gl.createShader(gl.FRAGMENT_SHADER);
        gl.shaderSource(fs, fsSource);
        gl.compileShader(fs);
        if (!gl.getShaderParameter(fs, gl.COMPILE_STATUS)) {
            console.error("Fragment Shader compiler error:", gl.getShaderInfoLog(fs));
            return null;
        }

        const prog = gl.createProgram();
        gl.attachShader(prog, vs);
        gl.attachShader(prog, fs);
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
            console.error("Shader Program linking error:", gl.getProgramInfoLog(prog));
            return null;
        }
        return prog;
    }

    _getVertexShaderSource() {
        return `
            attribute vec2 position;
            varying vec2 vTexCoord;
            void main() {
                vTexCoord = position * 0.5 + 0.5;
                vTexCoord.y = 1.0 - vTexCoord.y;
                gl_Position = vec4(position, 0.0, 1.0);
            }
        `;
    }

    _getFragmentShaderSource() {
        return `
            precision mediump float;
            varying vec2 vTexCoord;
            uniform sampler2D uTexture;
            uniform vec2 uResolution;
            uniform vec4 uTint;
            
            uniform bool uCrtEnabled;
            uniform bool uBloomEnabled;
            
            uniform bool uShockwaveActive;
            uniform vec2 uShockwaveCenter;
            uniform float uShockwaveRadius;

            void main() {
                vec2 uv = vTexCoord;

                if (uShockwaveActive) {
                    float dist = distance(uv, uShockwaveCenter);
                    if (dist < uShockwaveRadius && dist > uShockwaveRadius - 0.08) {
                        float diff = dist - uShockwaveRadius;
                        float pow = diff * (1.0 - dist / uShockwaveRadius) * 0.15;
                        vec2 dir = normalize(uv - uShockwaveCenter);
                        uv += dir * sin(diff * 75.0) * pow;
                    }
                }

                vec4 baseColor = texture2D(uTexture, uv);
                vec4 bloomColor = vec4(0.0);

                if (uBloomEnabled) {
                    float stepX = 1.8 / uResolution.x;
                    float stepY = 1.8 / uResolution.y;
                    
                    vec4 sample1 = texture2D(uTexture, uv + vec2(-stepX, -stepY));
                    vec4 sample2 = texture2D(uTexture, uv + vec2(0.0, -stepY));
                    vec4 sample3 = texture2D(uTexture, uv + vec2(stepX, -stepY));
                    vec4 sample4 = texture2D(uTexture, uv + vec2(-stepX, 0.0));
                    vec4 sample5 = texture2D(uTexture, uv + vec2(stepX, 0.0));
                    vec4 sample6 = texture2D(uTexture, uv + vec2(-stepX, stepY));
                    vec4 sample7 = texture2D(uTexture, uv + vec2(0.0, stepY));
                    vec4 sample8 = texture2D(uTexture, uv + vec2(stepX, stepY));

                    float threshold = 0.65;
                    
                    #define ADD_BLOOM(s) if ((s.r + s.g + s.b) / 3.0 > threshold) bloomColor += s * 0.25;
                    ADD_BLOOM(sample1);
                    ADD_BLOOM(sample2);
                    ADD_BLOOM(sample3);
                    ADD_BLOOM(sample4);
                    ADD_BLOOM(sample5);
                    ADD_BLOOM(sample6);
                    ADD_BLOOM(sample7);
                    ADD_BLOOM(sample8);
                }

                vec4 color = baseColor + bloomColor * 0.85;

                if (uTint.a > 0.0) {
                    color.rgb = mix(color.rgb, color.rgb * uTint.rgb, uTint.a);
                }

                float distFromCenter = distance(vTexCoord, vec2(0.5));
                float vignette = smoothstep(0.9, 0.42, distFromCenter);
                color.rgb = mix(color.rgb * 0.45, color.rgb, vignette);

                if (uCrtEnabled) {
                    float scanline = sin(uv.y * uResolution.y * 3.14159 * 0.85);
                    scanline = mix(0.92, 1.0, (scanline + 1.0) * 0.5);
                    color.rgb *= scanline;
                    
                    float noise = fract(sin(dot(uv, vec2(12.9898, 78.233))) * 43758.5453);
                    color.rgb += (noise - 0.5) * 0.02;
                }

                gl_FragColor = color;
            }
        `;
    }

    _getParticleVertexShader() {
        return `
            attribute vec2 position;
            attribute float size;
            attribute vec4 color;
            varying vec4 vColor;
            void main() {
                vColor = color;
                gl_Position = vec4(position, 0.0, 1.0);
                gl_PointSize = size;
            }
        `;
    }

    _getParticleFragmentShader() {
        return `
            precision mediump float;
            varying vec4 vColor;
            void main() {
                vec2 centerDist = gl_PointCoord - vec2(0.5);
                float distSq = dot(centerDist, centerDist);
                if (distSq > 0.25) {
                    discard;
                }
                float alpha = vColor.a * (1.0 - smoothstep(0.15, 0.25, distSq));
                gl_FragColor = vec4(vColor.rgb, alpha);
            }
        `;
    }
}
