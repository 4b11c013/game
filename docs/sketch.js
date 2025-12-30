// ========================================
// 3D 射擊遊戲 - 完整版
// ========================================

// 遊戲狀態常數
const LOADING = 0;
const MENU = 1;
const PLAY = 2;
const GAMEOVER = 3;
const WIN = 4;

// 全域變數 - 系統
let currentState = LOADING;
let gameFont;
let loadingProgress = 0;

// 全域變數 - 3D 模型
let gunModel = null;  // 槍枝模型（如果有載入的話）
let useGeometricGun = true;  // 是否使用幾何形狀槍枝
let zombieModel = null;  // 僵尸模型
let useZombieModel = false;  // 是否使用真實僵尸模型

// 槍枝貼圖
let gunTextures = [];  // 存儲所有貼圖

// 場景貼圖
let groundTexture;  // 地面貼圖
let skyboxImages = {};  // 天空盒 6 面貼圖
let menuCoverImage;  // 遊戲封面圖片

// 全域變數 - 音效
let soundGunshot;
let soundHit;
let soundHurt;
let soundReload;
let soundZombieGrowl;
let soundZombieHit;  // 殭屍中槍音效
let soundBGM;
let soundEnabled = true;
let audioReady = false;  // 音頻系統是否就緒

// 音頻振盪器（用於生成音效）
let oscillator;
let envelope;

// 全域變數 - 遊戲邏輯
let score = 0;
let health = 100;
let gameTime = 0;
let ammo = 30;          // 當前彈藥
let maxAmmo = 30;       // 彈匣容量
let isReloading = false;
let reloadTime = 0;
let lastShotTime = 0;   // 上次射擊時間
let shootCooldown = 150; // 射擊冷卻時間（毫秒）

// 波次系統
let currentWave = 1;        // 當前波次
let maxWave = 3;            // 最大波次（3關通關）
let enemiesPerWave = 5;     // 每波敵人數量
let enemiesKilled = 0;      // 本波已擊殺敵人數
let waveComplete = false;   // 本波是否完成
let nextWaveDelay = 0;      // 下一波倒數時間
let totalKills = 0;         // 總擊殺數

// 遊戲反饋文字
let feedbackMessages = [];  // 螢幕上的反饋訊息
let comboCount = 0;         // 連殺計數
let lastKillTime = 0;       // 上次擊殺時間
let comboTimeout = 180;     // 連殺超時（3秒）

// 玩家變數
let playerX = 0;
let playerY = -50;
let playerZ = 0;
let playerSpeed = 5;

// 攝影機變數
let camPan = 0;      // 左右旋轉 (Y軸)
let camTilt = 0;     // 上下旋轉 (X軸)
let mouseSensitivity = 0.003;

// 遊戲物件陣列
let enemies = [];
let bullets = [];

// 視覺效果
let damageFlash = 0;  // 受傷閃紅光
let rotationAngle = 0;
let muzzleFlash = false;  // 槍口火光
let muzzleFlashTimer = 0;  // 槍口火光計時器
let particles = [];  // 粒子特效陣列
let cameraShake = 0;  // 畫面震動

// 鍵盤狀態
let keys = {};

// ========================================
// 粒子類別（用於特效）
// ========================================
class Particle {
  constructor(x, y, z, vx, vy, vz, col, size, life) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.vx = vx;
    this.vy = vy;
    this.vz = vz;
    this.color = col;
    this.size = size;
    this.life = life;
    this.maxLife = life;
  }
  
  update() {
    this.x += this.vx;
    this.y += this.vy;
    this.z += this.vz;
    this.vy += 0.2;  // 重力
    this.life--;
  }
  
  draw() {
    push();
    translate(this.x, this.y, this.z);
    let alpha = map(this.life, 0, this.maxLife, 0, 255);
    // 設置顏色和透明度
    let r = red(this.color);
    let g = green(this.color);
    let b = blue(this.color);
    fill(r, g, b, alpha);
    noStroke();
    sphere(this.size);
    pop();
  }
  
  isDead() {
    return this.life <= 0;
  }
}

// ========================================
// p5.js 預載函式
// ========================================
function preload() {
  // 字體改為在 setup() 中異步載入，不阻塞 preload
  
  // 載入遊戲封面圖片
  menuCoverImage = loadImage(
    '遊戲封面.jpg',
    () => console.log('✓ 遊戲封面載入成功'),
    () => console.log('✗ 遊戲封面載入失敗')
  );
  
  // 載入槍枝 3D 模型（使用帶材質的 M4）
  gunModel = loadModel(
    'assets/models/m4/source/M4.obj',
    () => {
      console.log('✓ M4 槍枝模型載入成功');
      useGeometricGun = false;  // 切換到使用真實模型
    },
    () => {
      console.log('✗ 槍枝模型載入失敗，使用幾何槍枝');
      useGeometricGun = true;  // 使用幾何形狀作為備用
    }
  );
  
  // 載入槍枝貼圖（主要使用 Base_Color 貼圖）
  // M4 有多個材質，我們加載主要的幾個
  for (let i = 1; i <= 6; i++) {
    let texturePath = `assets/models/m4/textures/Material.00${i}_Base_Color.png`;
    gunTextures[i-1] = loadImage(
      texturePath,
      () => console.log(`✓ 載入貼圖 ${i} 成功`),
      () => console.log(`✗ 載入貼圖 ${i} 失敗`)
    );
  }
  
  // 載入地面貼圖
  groundTexture = loadImage(
    'assets/textures/地板.jpg',
    () => console.log('✓ 地面貼圖載入成功'),
    () => console.log('✗ 地面貼圖載入失敗')
  );
  
  // 載入天空盒 6 面貼圖
  const skyboxFaces = ['front', 'back', 'left', 'right', 'top', 'bottom'];
  skyboxFaces.forEach(face => {
    skyboxImages[face] = loadImage(
      `assets/textures/skybox_${face}.jpg`,
      () => console.log(`✓ 天空盒 ${face} 載入成功`),
      () => console.log(`✗ 天空盒 ${face} 載入失敗`)
    );
  });
  
  // 載入僵尸 3D 模型
  zombieModel = loadModel(
    'assets/models/zombie/ghoul@idles.obj',
    () => {
      console.log('✓ 僵尸模型載入成功');
      useZombieModel = true;  // 切換到使用真實僵尸模型
    },
    () => {
      console.log('✗ 僵尸模型載入失敗，使用方塊敵人');
      useZombieModel = false;
    }
  );
  
  console.log('開始載入遊戲資源...');
}

// ========================================
// p5.js 初始化函式
// ========================================
function setup() {
  createCanvas(windowWidth, windowHeight, WEBGL);
  textAlign(CENTER, CENTER);
  
  // 異步載入字體（不阻塞遊戲啟動）
  loadFont(
    'https://cdnjs.cloudflare.com/ajax/libs/topcoat/0.8.0/font/SourceCodePro-Bold.otf',
    (font) => {
      gameFont = font;
      textFont(gameFont);
      console.log('✓ 字體載入並設置成功');
    },
    () => {
      console.log('✗ 字體載入失敗，遊戲繼續（使用預設字體）');
    }
  );
  
  // 確保文字對齊設置正確
  textAlign(CENTER, CENTER);
  
  // 性能優化：降低畫質但提升流暢度
  frameRate(30);  // 限制幀率到 30 FPS（降低負擔）
  pixelDensity(1);  // 降低像素密度（提升性能）
  
  // 調整透視攝影機的近平面和遠平面
  perspective(PI/3, width/height, 0.1, 5000);  // near = 0.1 (非常近，避免物體被裁切), far = 5000
  
  // 異步載入音效（不阻塞遊戲啟動）
  loadSoundsAsync();
  
  // 啟用音頻上下文（需要用戶互動）
  try {
    getAudioContext().suspend();
  } catch(e) {
    console.log('音頻上下文初始化:', e);
  }
  
  // 載入進度改為在 draw() 中更新（更可靠）
  
  console.log('=== 遊戲初始化完成 ===');
  console.log('Canvas 大小:', width, 'x', height);
  console.log('按 F12 查看控制台訊息');
}

// ========================================
// 異步載入音效（不阻塞遊戲）
// ========================================
function loadSoundsAsync() {
  console.log('開始異步載入音效...');
  
  // 槍聲
  soundGunshot = loadSound(
    'assets/sounds/shot.mp3',
    () => console.log('✓ 槍聲載入成功'),
    () => console.log('✗ 槍聲載入失敗')
  );
  
  // 擊中音效
  soundHit = loadSound(
    'assets/sounds/hit.mp3',
    () => console.log('✓ 擊中音效載入成功'),
    () => console.log('✗ 擊中音效載入失敗')
  );
  
  // 殭屍中槍音效（額外的）
  soundZombieHit = loadSound(
    'assets/sounds/僵屍中槍.mp3',
    () => console.log('✓ 殭屍中槍音效載入成功'),
    () => console.log('✗ 殭屍中槍音效載入失敗')
  );
  
  // 受傷音效 - 注意檔名有空格
  soundHurt = loadSound(
    'assets/sounds/male hurt.mp3',
    () => console.log('✓ 受傷音效載入成功'),
    () => console.log('✗ 受傷音效載入失敗')
  );
  
  // 重裝彈藥
  soundReload = loadSound(
    'assets/sounds/reload.mp3',
    () => console.log('✓ 重裝音效載入成功'),
    () => console.log('✗ 重裝音效載入失敗')
  );
  
  // 殭屍吼叫
  soundZombieGrowl = loadSound(
    'assets/sounds/zombie_growl.mp3',
    () => console.log('✓ 殭屍吼叫音效載入成功'),
    () => console.log('✗ 殭屍吼叫音效載入失敗')
  );
  
  console.log('所有音效載入完成！');
}

// ========================================
// p5.js 主繪製迴圈
// ========================================
function draw() {
  try {
    // 背景 (如果有受傷閃光則變紅)
    if (damageFlash > 0) {
      background(100 + damageFlash, 20, 20);
      damageFlash -= 10;
    } else {
      background(20, 20, 30);
    }
    
    // 狀態機：根據目前狀態繪製對應畫面
    switch(currentState) {
      case LOADING:
        drawLoading();
        break;
      case MENU:
        drawMenu();
        break;
      case PLAY:
        drawPlay();
        break;
      case GAMEOVER:
        drawGameOver();
        break;
      case WIN:
        drawWin();
        break;
    }
  } catch(e) {
    // 如果發生錯誤，顯示錯誤訊息
    background(50, 0, 0);
    fill(255);
    textSize(20);
    text('遊戲發生錯誤', 0, -50);
    textSize(14);
    text('請按 F12 查看控制台', 0, -20);
    text('錯誤: ' + e.message, 0, 10);
    console.error('遊戲錯誤:', e);
  }
}

// ========================================
// 狀態 1: LOADING 載入畫面
// ========================================
function drawLoading() {
  // 更新載入進度
  updateLoadingProgress();
  
  push();
  
  // 標題文字
  fill(255);
  textSize(48);
  text('Loading...', 0, -100);
  
  // 載入進度條
  noFill();
  stroke(100, 150, 255);
  strokeWeight(3);
  rectMode(CENTER);
  rect(0, 0, 400, 30);
  
  // 進度填充
  noStroke();
  fill(100, 150, 255);
  rectMode(CENTER);
  let progressWidth = map(loadingProgress, 0, 100, 0, 400);
  rect(0, 0, progressWidth, 30);
  
  // 百分比文字
  fill(255);
  textSize(20);
  text(floor(loadingProgress) + '%', 0, 60);
  
  // 提示文字
  textSize(16);
  fill(150);
  text('Click to skip', 0, 120);
  
  pop();
  
  // 檢查是否完成載入
  if (loadingProgress >= 100) {
    currentState = MENU;
  }
}

// ========================================
// 狀態 2: MENU 主選單
// ========================================
function drawMenu() {
  push();
  
  // 繪製滿版封面圖片（背景）
  if (menuCoverImage) {
    push();
    // 設置固定攝影機
    let camDist = (height/2) / tan(PI/6);
    camera(0, 0, camDist, 0, 0, 0, 0, 1, 0);
    
    // 將封面放在攝影機前方很近的位置
    translate(0, 0, -camDist + 10);
    
    // 計算視野的實際寬高（在這個距離下）
    let fov = PI / 3;  // 60 度視野
    let distToPlane = camDist - 10;
    let visibleHeight = 2 * tan(fov / 2) * distToPlane;
    let visibleWidth = visibleHeight * (width / height);
    
    // 確保圖片完全填滿視野
    let imgAspect = menuCoverImage.width / menuCoverImage.height;
    let screenAspect = width / height;
    
    let targetWidth, targetHeight;
    if (imgAspect > screenAspect) {
      // 圖片較寬，以高度為準
      targetHeight = visibleHeight;
      targetWidth = targetHeight * imgAspect;
    } else {
      // 圖片較高或比例相同，以寬度為準
      targetWidth = visibleWidth;
      targetHeight = targetWidth / imgAspect;
    }
    
    // 繪製滿版封面
    texture(menuCoverImage);
    noStroke();
    rectMode(CENTER);
    rect(0, 0, targetWidth, targetHeight);
    pop();
  }
  
  // 開始按鈕提示（疊在封面上）
  push();
  translate(0, 100, 0);  // 往下移到畫面中下方
  let pulseScale = 1 + sin(frameCount * 0.05) * 0.1;
  scale(pulseScale);
  
  // 半透明背景讓文字更清楚
  fill(0, 0, 0, 180);
  noStroke();
  rectMode(CENTER);
  rect(0, 0, 380, 70, 15);
  
  // 文字
  fill(255, 220, 0);
  textSize(36);
  text('CLICK TO START', 0, 10);
  pop();
  
  // 音效測試提示
  push();
  translate(0, 170, 0);
  fill(100, 255, 100);
  textSize(16);
  text('Audio will start after click', 0, 0);
  pop();
  
  // 控制說明（放在下方）
  push();
  translate(0, 270, 0);
  
  // 半透明背景
  fill(0, 0, 0, 160);
  noStroke();
  rectMode(CENTER);
  rect(0, 35, 350, 160, 10);
  
  fill(220, 220, 220);
  textSize(20);
  text('CONTROLS', 0, -40);
  
  textSize(15);
  fill(200, 200, 200);
  text('WASD - Move', 0, -10);
  text('Mouse - Look Around', 0, 12);
  text('Click - Shoot', 0, 34);
  text('R - Reload', 0, 56);
  text('M - Toggle Sound', 0, 78);
  
  pop();
}

// ========================================
// 狀態 3: PLAY 遊戲進行畫面
// ========================================
function drawPlay() {
  // 遊戲時間增加
  gameTime++;
  
  // 背景音樂循環播放（移除，因為容易被瀏覽器阻擋）
  // if (soundEnabled && soundBGM && !soundBGM.isPlaying()) {
  //   soundBGM.setVolume(0.3);
  //   soundBGM.loop();
  // }
  
  // 處理重裝彈藥倒數
  if (isReloading) {
    reloadTime--;
    if (reloadTime <= 0) {
      isReloading = false;
      ammo = maxAmmo;
    }
  }
  
  // === 修正透視設定（防止物件被切掉）===
  perspective(PI/3, width/height, 0.1, 5000);  // near = 0.1 (避免往下看時物體消失), far = 5000
  
  // === 處理玩家移動 ===
  handlePlayerMovement();
  
  // === 設定攝影機 ===
  setupCamera();
  
  // === 場景燈光 ===
  ambientLight(80);
  pointLight(255, 255, 255, playerX, playerY - 300, playerZ + 200);
  directionalLight(100, 100, 150, 0, 1, -0.5);
  
  // === 繪製場景 ===
  drawEnvironment();
  
  // === 更新與繪製敵人 ===
  updateAndDrawEnemies();
  
  // === 更新與繪製子彈 ===
  updateAndDrawBullets();
  
  // === 更新並繪製粒子特效 ===
  updateAndDrawParticles();
  
  // === 更新槍口火光計時器 ===
  if (muzzleFlashTimer > 0) {
    muzzleFlashTimer--;
    if (muzzleFlashTimer === 0) {
      muzzleFlash = false;
    }
  }
  
  // === 更新連殺計時器 ===
  if (frameCount - lastKillTime > comboTimeout) {
    comboCount = 0;
  }
  
  // === 禁用深度測試，繪製所有UI層（HUD、反饋訊息、準心、槍）===
  drawingContext.disable(drawingContext.DEPTH_TEST);
  
  // === 繪製 HUD（分數、血量、彈藥等）===
  drawHUD();
  
  // === 更新並繪製反饋訊息（擊殺、連殺、獎勵等浮動文字）===
  updateAndDrawFeedback();
  
  // === 繪製玩家準心 ===
  drawCrosshair();
  
  // === 繪製槍枝 ===
  drawGun();
  
  // === 重新啟用深度測試 ===
  drawingContext.enable(drawingContext.DEPTH_TEST);
  
  // === 檢查遊戲結束條件 ===
  if (health <= 0) {
    currentState = GAMEOVER;
    // 停止背景音樂（如果有的話）
    // if (soundBGM && soundBGM.isPlaying()) {
    //   soundBGM.stop();
    // }
  }
}

// ========================================
// 遊戲邏輯：玩家移動
// ========================================
function handlePlayerMovement() {
  // WASD 移動控制
  let moveX = 0;
  let moveZ = 0;
  
  if (keys['w'] || keys['W']) {
    moveX += sin(camPan) * playerSpeed;
    moveZ += cos(camPan) * playerSpeed;
  }
  if (keys['s'] || keys['S']) {
    moveX -= sin(camPan) * playerSpeed;
    moveZ -= cos(camPan) * playerSpeed;
  }
  if (keys['a'] || keys['A']) {
    moveX -= cos(camPan) * playerSpeed;  // 改為減號（向左）
    moveZ += sin(camPan) * playerSpeed;  // 改為加號
  }
  if (keys['d'] || keys['D']) {
    moveX += cos(camPan) * playerSpeed;  // 改為加號（向右）
    moveZ -= sin(camPan) * playerSpeed;  // 改為減號
  }
  
  playerX += moveX;
  playerZ -= moveZ;
  
  // 限制玩家移動範圍（配合加大的地面）
  playerX = constrain(playerX, -1800, 1800);
  playerZ = constrain(playerZ, -1800, 1800);
}

// ========================================
// 遊戲邏輯：設定攝影機
// ========================================
function setupCamera() {
  // 計算攝影機位置
  let camX = playerX;
  let camY = playerY;
  let camZ = playerZ;
  
  // 計算攝影機看向的位置
  let lookX = playerX + sin(camPan) * cos(camTilt) * 100;
  let lookY = playerY + sin(camTilt) * 100;
  let lookZ = playerZ - cos(camPan) * cos(camTilt) * 100;
  
  camera(camX, camY, camZ, lookX, lookY, lookZ, 0, 1, 0);
}

// ========================================
// 遊戲邏輯：繪製環境
// ========================================
function drawEnvironment() {
  // === 天空盒 ===
  drawSkybox();
  
  // === 地面 ===
  drawGround();
  
  // === 简单边界墙（可选）===
  // drawWalls();  // 如果不想要墙壁，注释掉这行
}

// 繪製天空盒
function drawSkybox() {
  push();
  
  // 关闭光照，让天空盒显示原始颜色
  noLights();
  
  // 天空盒大小（超大，确保在所有物体外面）
  let skyboxSize = 5000;  // 从 2500 增加到 5000
  
  // 天空盒跟随玩家位置（视觉上永远在远处）
  translate(playerX, playerY, playerZ);
  
  noStroke();
  
  // 如果天空盒贴图都加载成功
  if (skyboxImages.front && skyboxImages.back && skyboxImages.left && 
      skyboxImages.right && skyboxImages.top && skyboxImages.bottom) {
    
    // 设置贴图模式，防止变形
    textureMode(NORMAL);
    
    // 前面
    push();
    translate(0, 0, -skyboxSize/2);
    texture(skyboxImages.front);
    noStroke();
    beginShape();
    vertex(-skyboxSize/2, -skyboxSize/2, 0, 0, 0);
    vertex(skyboxSize/2, -skyboxSize/2, 0, 1, 0);
    vertex(skyboxSize/2, skyboxSize/2, 0, 1, 1);
    vertex(-skyboxSize/2, skyboxSize/2, 0, 0, 1);
    endShape(CLOSE);
    pop();
    
    // 后面
    push();
    translate(0, 0, skyboxSize/2);
    rotateY(PI);
    texture(skyboxImages.back);
    noStroke();
    beginShape();
    vertex(-skyboxSize/2, -skyboxSize/2, 0, 0, 0);
    vertex(skyboxSize/2, -skyboxSize/2, 0, 1, 0);
    vertex(skyboxSize/2, skyboxSize/2, 0, 1, 1);
    vertex(-skyboxSize/2, skyboxSize/2, 0, 0, 1);
    endShape(CLOSE);
    pop();
    
    // 左面
    push();
    translate(-skyboxSize/2, 0, 0);
    rotateY(PI/2);
    texture(skyboxImages.left);
    noStroke();
    beginShape();
    vertex(-skyboxSize/2, -skyboxSize/2, 0, 0, 0);
    vertex(skyboxSize/2, -skyboxSize/2, 0, 1, 0);
    vertex(skyboxSize/2, skyboxSize/2, 0, 1, 1);
    vertex(-skyboxSize/2, skyboxSize/2, 0, 0, 1);
    endShape(CLOSE);
    pop();
    
    // 右面
    push();
    translate(skyboxSize/2, 0, 0);
    rotateY(-PI/2);
    texture(skyboxImages.right);
    noStroke();
    beginShape();
    vertex(-skyboxSize/2, -skyboxSize/2, 0, 0, 0);
    vertex(skyboxSize/2, -skyboxSize/2, 0, 1, 0);
    vertex(skyboxSize/2, skyboxSize/2, 0, 1, 1);
    vertex(-skyboxSize/2, skyboxSize/2, 0, 0, 1);
    endShape(CLOSE);
    pop();
    
    // 上面
    push();
    translate(0, -skyboxSize/2, 0);
    rotateX(PI/2);
    texture(skyboxImages.top);
    noStroke();
    beginShape();
    vertex(-skyboxSize/2, -skyboxSize/2, 0, 0, 0);
    vertex(skyboxSize/2, -skyboxSize/2, 0, 1, 0);
    vertex(skyboxSize/2, skyboxSize/2, 0, 1, 1);
    vertex(-skyboxSize/2, skyboxSize/2, 0, 0, 1);
    endShape(CLOSE);
    pop();
    
    // 下面（通常被地面遮住，简化处理）
    push();
    translate(0, skyboxSize/2, 0);
    rotateX(-PI/2);
    texture(skyboxImages.bottom);
    noStroke();
    beginShape();
    vertex(-skyboxSize/2, -skyboxSize/2, 0, 0, 0);
    vertex(skyboxSize/2, -skyboxSize/2, 0, 1, 0);
    vertex(skyboxSize/2, skyboxSize/2, 0, 1, 1);
    vertex(-skyboxSize/2, skyboxSize/2, 0, 0, 1);
    endShape(CLOSE);
    pop();
    
  } else {
    // 备用：纯色天空
    background(20, 25, 35);
  }
  
  pop();
}

// 繪製地面
function drawGround() {
  push();
  translate(0, 50, 0);
  
  // 主地面（使用真實貼圖）- 加大尺寸
  if (groundTexture) {
    // 應用地面貼圖
    texture(groundTexture);
    noStroke();
  } else {
    // 備用：純色地面
    fill(45, 55, 50);
    noStroke();
  }
  
  box(4000, 5, 4000);  // 從 2000 增加到 4000（2倍大）
  
  // 地板网格线（性能優化：減少線條數量）
  stroke(0, 255, 100, 40);
  strokeWeight(1);
  for (let i = -2000; i <= 2000; i += 200) {  // 從 100 增加到 200（減少一半線條）
    line(i, 0, -2000, i, 0, 2000);
    line(-2000, 0, i, 2000, 0, i);
  }
  
  // 中心十字标记（橙色）
  stroke(255, 150, 0, 100);
  strokeWeight(3);
  line(-100, 0, 0, 100, 0, 0);
  line(0, 0, -100, 0, 0, 100);
  
  pop();
}

// 可選：繪製邊界牆壁（如果需要限制範圍）
function drawWalls() {
  push();
  fill(60, 60, 65);
  noStroke();
  
  let wallHeight = 150;
  let wallThickness = 20;
  let wallDistance = 900;
  
  // 四面墙
  translate(0, -wallHeight/2, -wallDistance);
  box(1800, wallHeight, wallThickness);  // 北
  
  translate(0, 0, wallDistance * 2);
  box(1800, wallHeight, wallThickness);  // 南
  
  translate(wallDistance, 0, -wallDistance);
  box(wallThickness, wallHeight, 1800);  // 东
  
  translate(-wallDistance * 2, 0, 0);
  box(wallThickness, wallHeight, 1800);  // 西
  
  pop();
}

// ========================================
// 遊戲邏輯：更新與繪製敵人
// ========================================
function updateAndDrawEnemies() {
  // 波次系統：根據波次生成敵人
  if (!waveComplete && enemies.length < enemiesPerWave && enemiesKilled < enemiesPerWave) {
    spawnEnemy();
  }
  
  // 檢查本波是否完成
  if (enemies.length === 0 && enemiesKilled >= enemiesPerWave && !waveComplete) {
    waveComplete = true;
    nextWaveDelay = 180;  // 3 秒準備下一波（60 FPS * 3）
  }
  
  // 準備下一波
  if (waveComplete && nextWaveDelay > 0) {
    nextWaveDelay--;
    if (nextWaveDelay === 0) {
      startNextWave();
    }
  }
  
  // 更新每個敵人
  for (let i = enemies.length - 1; i >= 0; i--) {
    let enemy = enemies[i];
    
    // 敵人追蹤玩家
    let dx = playerX - enemy.x;
    let dz = playerZ - enemy.z;
    let distance = sqrt(dx * dx + dz * dz);
    
    if (distance > 50) {
      enemy.x += (dx / distance) * enemy.speed;
      enemy.z += (dz / distance) * enemy.speed;
    }
    
    // 偶爾發出殭屍吼叫聲
    if (soundEnabled && random(1) < 0.001 && distance < 300) {
      if (soundZombieGrowl && soundZombieGrowl.isLoaded()) {
        soundZombieGrowl.setVolume(0.3);
        soundZombieGrowl.play();
      }
    }
    
    // 繪製敵人
    push();
    translate(enemy.x, enemy.y, enemy.z);
    
    // 讓僵尸面向玩家
    let angleToPlayer = atan2(playerX - enemy.x, playerZ - enemy.z);
    rotateY(angleToPlayer);
    
    // 使用僵尸模型或方塊
    if (useZombieModel && zombieModel) {
      // 使用真實僵尸模型
      push();
      
      // 根據類型調整大小
      let modelScale = enemy.size / 100;  // 基準縮放（更小）
      scale(modelScale);
      
      // 調整模型方向：上下翻轉 + 180度
      rotateX(PI);     // X軸旋轉180度（上下翻轉）
      rotateY(PI);     // Y軸旋轉180度
      
      // 根據類型顯示不同顏色（簡化渲染）
      fill(enemy.color.r, enemy.color.g, enemy.color.b);
      noStroke();
      noLights();  // 關閉光照以提升性能
      
      // 顯示僵尸模型
      model(zombieModel);
      
      pop();
    } else {
      // 備用：使用方塊
      rotateY(frameCount * 0.05);
      fill(enemy.color.r, enemy.color.g, enemy.color.b);
      stroke(enemy.color.r + 50, enemy.color.g + 50, enemy.color.b + 50);
      strokeWeight(2);
      box(enemy.size);
    }
    
    // 顯示血量條（在僵尸頭頂上方）
    push();
    // 根據僵尸大小和模型高度，將血條放在頭頂上方
    let healthBarHeight = -enemy.size * 1.5;  // 增加高度，確保在頭頂上方
    translate(0, healthBarHeight, 0);
    
    // 讓血條始終面向相機
    // 先取消僵尸的旋轉，回到世界坐標系
    rotateY(-angleToPlayer);
    // 然後計算從敵人到玩家（相機）的角度，讓血條面向玩家
    let angleToCamera = atan2(playerX - enemy.x, playerZ - enemy.z);
    rotateY(angleToCamera);
    
    // 血量條背景
    fill(50, 50, 50);
    noStroke();
    rectMode(CENTER);
    rect(0, 0, enemy.size, 5);
    
    // 血量條填充
    let healthPercent = enemy.health / enemy.maxHealth;
    if (healthPercent > 0.6) {
      fill(100, 255, 100);  // 綠色
    } else if (healthPercent > 0.3) {
      fill(255, 200, 0);    // 黃色
    } else {
      fill(255, 50, 50);    // 紅色
    }
    rect(0, 0, enemy.size * healthPercent, 5);
    pop();
    
    pop();
    
    // 檢查敵人是否撞到玩家（根據僵尸大小調整碰撞範圍）
    let distToPlayer = dist(playerX, playerZ, enemy.x, enemy.z);
    let collisionRange = enemy.size * 0.8;  // 根據僵尸大小調整
    
    if (distToPlayer < collisionRange) {
      // 玩家受傷（根據敵人類型造成不同傷害）
      let damage = 5;
      if (enemy.type === 'medium') damage = 8;
      if (enemy.type === 'large') damage = 15;
      
      health -= damage;
      score -= damage;
      damageFlash = 150;  // 觸發紅光閃爍
      
      // 顯示傷害數字
      addFeedbackMessage('-' + damage, playerX, playerY, playerZ, color(255, 50, 50));
      
      // 播放受傷音效
      if (soundEnabled) {
        if (soundHurt && soundHurt.isLoaded()) {
          soundHurt.setVolume(0.5);
          soundHurt.play();
        } else {
          playSynthHurt();
        }
      }
      
      // 敵人重生
      enemies.splice(i, 1);
      spawnEnemy();
    }
  }
}

// ========================================
// 遊戲邏輯：生成敵人
// ========================================
function spawnEnemy() {
  let angle = random(TWO_PI);
  let distance = random(400, 800);  // 增加生成距離，配合更大的地面
  
  // 隨機選擇殭屍類型
  let zombieType = random();
  let type, health, size, speed, color, scoreValue;
  
  if (zombieType < 0.5) {
    // 50% 機率：小殭屍（1 槍倒）
    type = 'small';
    health = 1;
    size = 30;
    speed = random(2, 3);
    color = { r: 255, g: 100, b: 100 };  // 淺紅色
    scoreValue = 5;
  } else if (zombieType < 0.85) {
    // 35% 機率：中殭屍（2-3 槍倒）
    type = 'medium';
    health = random() < 0.5 ? 2 : 3;
    size = 45;
    speed = random(1.5, 2.5);
    color = { r: 200, g: 50, b: 50 };  // 深紅色
    scoreValue = 15;
  } else {
    // 15% 機率：大殭屍（7-8 槍倒）
    type = 'large';
    health = random() < 0.5 ? 7 : 8;
    size = 65;
    speed = random(0.8, 1.5);
    color = { r: 150, g: 20, b: 20 };  // 暗紅色
    scoreValue = 50;
  }
  
  enemies.push({
    x: playerX + cos(angle) * distance,
    y: 0,
    z: playerZ + sin(angle) * distance,
    type: type,
    maxHealth: health,
    health: health,
    size: size,
    speed: speed,
    color: color,
    scoreValue: scoreValue
  });
}

// ========================================
// 遊戲邏輯：更新與繪製子彈
// ========================================
function updateAndDrawBullets() {
  for (let i = bullets.length - 1; i >= 0; i--) {
    let bullet = bullets[i];
    
    // 更新子彈位置
    bullet.x += bullet.vx;
    bullet.y += bullet.vy;
    bullet.z += bullet.vz;
    bullet.life--;
    
    // 繪製子彈（加強視覺效果）
    push();
    translate(bullet.x, bullet.y, bullet.z);
    
    // 子彈核心（亮黃色）
    fill(255, 255, 100);
    noStroke();
    sphere(6);
    
    // 子彈光暈（發光效果）
    fill(255, 255, 0, 100);
    sphere(10);
    
    // 子彈拖尾（沿著飛行方向）
    push();
    let trailLength = 15;
    // 計算子彈飛行方向
    let dirX = -bullet.vx;
    let dirY = -bullet.vy;
    let dirZ = -bullet.vz;
    
    // 繪製拖尾
    for (let i = 1; i <= 3; i++) {
      translate(dirX * (trailLength / 3), dirY * (trailLength / 3), dirZ * (trailLength / 3));
      let alpha = map(i, 1, 3, 150, 0);
      fill(255, 200, 0, alpha);
      sphere(6 - i * 1.5);
    }
    pop();
    
    pop();
    
    // 檢查子彈是否擊中敵人（增大檢測範圍以匹配僵尸模型）
    for (let j = enemies.length - 1; j >= 0; j--) {
      let enemy = enemies[j];
      let d = dist(bullet.x, bullet.z, enemy.x, enemy.z);
      
      // 增大碰撞檢測範圍，讓整個僵尸模型都可以被擊中
      let hitRadius = enemy.size * 1.2;  // 增加20%範圍
      let hitHeight = enemy.size * 1.5;  // 垂直方向更寬鬆
      
      if (d < hitRadius && abs(bullet.y - enemy.y) < hitHeight) {
        // 擊中敵人！扣血
        enemy.health--;
        
        // 生成擊中粒子效果（血液飛濺）
        createHitParticles(bullet.x, bullet.y, bullet.z, enemy.color);
        
        bullets.splice(i, 1);
        
        // 檢查敵人是否死亡
        if (enemy.health <= 0) {
          // 殭屍死亡 - 播放死亡音效（hit.mp3）
          if (soundEnabled) {
            if (soundHit && soundHit.isLoaded()) {
              soundHit.setVolume(0.55);
              soundHit.play();
            } else {
              playSynthHit();
            }
          }
          score += enemy.scoreValue;  // 根據類型給予不同分數
          totalKills++;  // 總擊殺數
          
          // 連殺系統
          if (frameCount - lastKillTime < comboTimeout) {
            comboCount++;
          } else {
            comboCount = 1;
          }
          lastKillTime = frameCount;
          
          // 顯示擊殺反饋
          let killMessage = '+' + enemy.scoreValue;
          if (comboCount >= 2) {
            killMessage = 'x' + comboCount + ' COMBO! +' + enemy.scoreValue;
          }
          addFeedbackMessage(killMessage, enemy.x, enemy.y, enemy.z, color(255, 255, 100));
          
          // 生成死亡爆炸粒子
          createDeathParticles(enemy.x, enemy.y, enemy.z, enemy.color, enemy.size);
          
          enemies.splice(j, 1);
          enemiesKilled++;  // 波次系統：增加擊殺計數
          // 不再自動刷新敵人，由波次系統控制
        } else {
          // 擊中但未死亡 - 播放殭屍中槍音效
          if (soundEnabled) {
            if (soundZombieHit && soundZombieHit.isLoaded()) {
              soundZombieHit.setVolume(0.5);
              soundZombieHit.play();
            }
          }
        }
        
        break;
      }
    }
    
    // 移除超時的子彈
    if (bullet.life <= 0) {
      bullets.splice(i, 1);
    }
  }
}

// ========================================
// 遊戲邏輯：繪製準心
// ========================================
function drawCrosshair() {
  // 準心繪製在獨立的螢幕空間（2D 覆蓋層）
  push();
  
  // 使用固定攝影機，不受場景影響
  let camDist = (height/2) / tan(PI/6);
  camera(0, 0, camDist, 0, 0, 0, 0, 1, 0);
  
  // 將準心放置在攝影機前方極近的位置（確保永遠在最上層）
  translate(0, 0, -camDist + 10);  // 從 50 改成 10，更靠近相機
  
  stroke(0, 255, 0);
  strokeWeight(3);
  noFill();
  
  // 十字準心
  line(-20, 0, -5, 0);
  line(5, 0, 20, 0);
  line(0, -20, 0, -5);
  line(0, 5, 0, 20);
  
  // 中心圓
  circle(0, 0, 5);
  pop();
}

// ========================================
// 遊戲邏輯：繪製槍枝
// ========================================
function drawGun() {
  // 槍枝固定在螢幕右下角（獨立螢幕空間）
  push();
  
  // 使用固定攝影機，不受場景影響
  let camDist = (height/2) / tan(PI/6);
  camera(0, 0, camDist, 0, 0, 0, 0, 1, 0);
  
  // 槍枝位置：右下角
  let gunX = 850;  // 更靠右（從 280 增加到 380）
  let gunY = 300;  // 更靠下（從 280 增加到 350）
  let gunZ = -camDist + 100;  // 靠近玩家的距離
  
  translate(gunX, gunY, gunZ);
  
  // 射擊後座力效果
  let recoilOffset = 0;
  if (millis() - lastShotTime < 100) {
    recoilOffset = map(millis() - lastShotTime, 0, 100, 15, 0);
  }
  translate(0, 0, recoilOffset);
  
  if (useGeometricGun) {
    // 使用幾何形狀繪製簡單的槍枝
    rotateY(-PI/6);  // 微微傾斜
    rotateZ(-PI/12);
    drawGeometricGun();
  } else {
    // 使用真實 3D 模型
    if (gunModel) {
      // M4 模型調整
      push();
      
      // 增加槍枝專屬光源
      pointLight(255, 255, 255, 0, 0, 100);
      ambientLight(150, 150, 150);
      
      scale(1.2);  // 大小不變
      
      // 調整旋轉（位置不變）
      rotateY(-PI/24);       // 稍微右轉
      rotateZ(0);           // 不傾斜
      rotateX(-PI);         // -180度翻轉（修正上下）
      
      // 應用貼圖材質
      noStroke();           // 關閉線框
      
      // 如果有載入貼圖，使用第一個主要貼圖
      if (gunTextures.length > 0 && gunTextures[0]) {
        texture(gunTextures[0]);  // 使用 Base_Color 貼圖
      } else {
        // 如果貼圖沒載入，使用深灰色
        fill(80, 80, 90);
        specularMaterial(100, 100, 110);
        shininess(20);
      }
      
      model(gunModel);
      
      // 槍口火光（3D 模型槍專用）- 在同一個坐標系中
      if (muzzleFlash) {
        // 火光位置：槍管前方（因為槍已經旋轉 180 度，所以 Z 是正值）
        push();
        translate(-5, 0, 500);  // 調整到槍口位置
        
        // 隨機火光顏色和大小
        let flareSize = random(15, 25);
        
        // 內核：亮黃色
        fill(255, 255, 200, 255);
        noStroke();
        sphere(flareSize * 0.5);
        
        // 中層：橙色
        fill(255, 180, 0, 200);
        sphere(flareSize * 0.8);
        
        // 外層：紅色光暈
        fill(255, 100, 0, 100);
        sphere(flareSize);
        
        pop();
      }
      
      pop();
    } else {
      // 如果模型還沒載入完成，暫時顯示幾何槍枝
      rotateY(-PI/6);
      rotateZ(-PI/12);
      drawGeometricGun();
    }
  }
  
  pop();
}

// ========================================
// 繪製幾何形狀槍枝（臨時用）
// ========================================
function drawGeometricGun() {
  // 整體放大
  scale(2);
  
  // 槍身（主體）
  push();
  fill(40, 40, 45);
  stroke(30, 30, 35);
  strokeWeight(1);
  translate(0, 0, -10);
  box(4, 5, 25);
  pop();
  
  // 槍管
  push();
  fill(50, 50, 55);
  stroke(40, 40, 45);
  translate(0, -1.5, -25);
  cylinder(2, 18);
  pop();
  
  // 槍把（握把）
  push();
  fill(35, 25, 20);
  stroke(25, 15, 10);
  translate(0, 6, -5);
  rotateZ(PI/6);
  box(3, 10, 4);
  pop();
  
  // 準星
  push();
  fill(255, 200, 0);
  noStroke();
  translate(0, -4.5, -25);
  box(0.8, 1.5, 0.8);
  pop();
  
  // 槍口火光效果（剛射擊時顯示）
  if (millis() - lastShotTime < 50) {
    push();
    translate(0, -1.5, -34);
    
    // 隨機火光
    fill(255, random(150, 255), 0, 200);
    noStroke();
    
    let flareSize = random(4, 6);
    sphere(flareSize);
    
    // 外層光暈
    fill(255, 100, 0, 100);
    sphere(flareSize * 1.5);
    pop();
  }
}

// ========================================
// 遊戲邏輯：繪製 HUD
// ========================================
function drawHUD() {
  // HUD 使用 2D 覆蓋層繪製（固定在螢幕上，不受深度影響）
  push();
  camera(0, 0, (height/2) / tan(PI/6), 0, 0, 0, 0, 1, 0);
  
  // 分數顯示（左上角）
  push();
  translate(-width/2 + 120, -height/2 + 40, 0);
  fill(255, 255, 100);
  textSize(28);
  textAlign(LEFT, TOP);
  text('Score: ' + score, 0, 0);
  pop();
  
  // 生命值顯示（左上角）
  push();
  translate(-width/2 + 120, -height/2 + 75, 0);
  
  // 生命值條背景
  fill(100, 50, 50);
  noStroke();
  rectMode(CORNER);
  rect(0, 0, 200, 20);
  
  // 生命值條填充
  let healthColor = color(100, 255, 100);
  if (health < 50) healthColor = color(255, 200, 0);
  if (health < 25) healthColor = color(255, 50, 50);
  
  fill(healthColor);
  rect(0, 0, map(health, 0, 100, 0, 200), 20);
  
  // 生命值文字
  fill(255);
  textSize(16);
  textAlign(LEFT, TOP);
  text('HP: ' + floor(health), 5, 2);
  pop();
  
  // 彈藥顯示（左上角）
  push();
  translate(-width/2 + 120, -height/2 + 110, 0);
  
  // 彈藥文字
  let ammoColor = color(255, 255, 255);
  if (ammo === 0) ammoColor = color(255, 50, 50);
  else if (ammo < 10) ammoColor = color(255, 200, 0);
  
  fill(ammoColor);
  textSize(24);
  textAlign(LEFT, TOP);
  text('Ammo: ' + ammo + ' / ' + maxAmmo, 0, 0);
  
  // 重裝提示
  if (isReloading) {
    fill(255, 200, 0);
    textSize(18);
    text('Reloading...', 0, 30);
  } else if (ammo === 0) {
    fill(255, 100, 100);
    textSize(18);
    text('Press R to Reload!', 0, 30);
  }
  pop();
  
  // 時間顯示（右上角）
  push();
  translate(width/2 - 120, -height/2 + 40, 0);
  fill(150, 200, 255);
  textSize(24);
  textAlign(RIGHT, TOP);
  let seconds = floor(gameTime / 60);
  text('Time: ' + seconds + 's', 0, 0);
  pop();
  
  // 波次顯示（右上角，最顯眼）
  push();
  translate(width/2 - 120, -height/2 + 75, 0);
  fill(255, 200, 100);
  textSize(28);
  textAlign(RIGHT, TOP);
  text('Wave ' + currentWave, 0, 0);
  pop();
  
  // 敵人數量顯示（右上角）
  push();
  translate(width/2 - 120, -height/2 + 110, 0);
  fill(255, 150, 150);
  textSize(20);
  textAlign(RIGHT, TOP);
  let remainingEnemies = enemiesPerWave - enemiesKilled;
  text('Remaining: ' + remainingEnemies + ' / ' + enemiesPerWave, 0, 0);
  pop();
  
  // 總擊殺數（右上角）
  push();
  translate(width/2 - 120, -height/2 + 145, 0);
  fill(200, 200, 255);
  textSize(18);
  textAlign(RIGHT, TOP);
  text('Total Kills: ' + totalKills, 0, 0);
  pop();
  
  // 音效狀態（右上角）
  push();
  translate(width/2 - 120, -height/2 + 175, 0);
  fill(soundEnabled ? color(100, 255, 100) : color(150, 150, 150));
  textSize(16);
  textAlign(RIGHT, TOP);
  text('Sound: ' + (soundEnabled ? 'ON' : 'OFF') + ' (M)', 0, 0);
  pop();
  
  // 連殺顯示（螢幕中上方，醒目）
  if (comboCount >= 2) {
    push();
    translate(0, -height/2 + 150, 0);
    
    // 背景
    fill(0, 0, 0, 100);
    noStroke();
    rectMode(CENTER);
    rect(0, 0, 250, 60);
    
    // 連殺文字
    let comboColor = color(255, 200, 0);
    if (comboCount >= 5) comboColor = color(255, 100, 0);
    if (comboCount >= 10) comboColor = color(255, 50, 50);
    
    fill(comboColor);
    textSize(36);
    textAlign(CENTER, CENTER);
    text('x' + comboCount + ' COMBO!', 0, -5);
    
    // 連殺描述
    let comboText = '';
    if (comboCount >= 10) comboText = 'UNSTOPPABLE!';
    else if (comboCount >= 7) comboText = 'INSANE!';
    else if (comboCount >= 5) comboText = 'ON FIRE!';
    else if (comboCount >= 3) comboText = 'KILLING SPREE!';
    
    if (comboText) {
      fill(255, 255, 100);
      textSize(18);
      text(comboText, 0, 20);
    }
    
    pop();
  }
  
  // 下一波倒數提示（中間顯示）
  if (waveComplete && nextWaveDelay > 0) {
    push();
    translate(0, -100, 0);
    
    // 背景框
    fill(0, 0, 0, 150);
    noStroke();
    rectMode(CENTER);
    rect(0, 0, 400, 100);
    
    // 波次完成文字
    fill(100, 255, 100);
    textSize(36);
    textAlign(CENTER, CENTER);
    text('WAVE ' + currentWave + ' COMPLETE!', 0, -20);
    
    // 倒數提示
    let secondsLeft = ceil(nextWaveDelay / 60);
    fill(255, 255, 100);
    textSize(24);
    text('Next Wave in ' + secondsLeft + 's', 0, 20);
    pop();
  }
  
  pop();
}

// ========================================
// 狀態 4: GAMEOVER 結束畫面
// ========================================
function drawGameOver() {
  push();
  
  // 遊戲結束標題
  fill(255, 80, 80);
  textSize(72);
  text('GAME OVER', 0, -200);
  
  // 失敗資訊
  fill(255, 150, 150);
  textSize(28);
  text('You died at Wave ' + currentWave, 0, -130);
  
  // 最終分數
  fill(255, 200, 100);
  textSize(48);
  text('Final Score: ' + score, 0, -70);
  
  // 擊殺數
  fill(150, 200, 255);
  textSize(32);
  text('Total Kills: ' + totalKills, 0, -20);
  
  // 存活時間
  fill(180, 180, 220);
  textSize(28);
  let survivalTime = floor(gameTime / 60);
  text('Survival Time: ' + survivalTime + 's', 0, 20);
  
  // 評價
  fill(200);
  textSize(24);
  let rating = 'Keep Trying!';
  if (totalKills >= 5) rating = 'Not Bad!';
  if (totalKills >= 10) rating = 'Good Effort!';
  if (currentWave >= 2) rating = 'Almost There!';
  text(rating, 0, 60);
  
  // 重玩按鈕提示
  push();
  let pulseScale = 1 + sin(frameCount * 0.06) * 0.15;
  scale(pulseScale);
  
  fill(100, 255, 100);
  textSize(32);
  text('Click to Return to Menu', 0, 120);
  pop();
  
  // 快速重玩提示
  fill(150);
  textSize(20);
  text('or Press R to Restart', 0, 170);
  
  pop();
}

// ========================================
// 狀態 5: WIN 勝利畫面
// ========================================
function drawWin() {
  push();
  
  // 勝利標題
  fill(255, 215, 0);  // 金色
  textSize(80);
  text('VICTORY!', 0, -200);
  
  // 副標題
  fill(100, 255, 100);
  textSize(32);
  text('You Survived All 3 Waves!', 0, -140);
  
  // 最終分數
  fill(255, 200, 100);
  textSize(48);
  text('Final Score: ' + score, 0, -80);
  
  // 擊殺數
  fill(150, 200, 255);
  textSize(36);
  text('Total Kills: ' + totalKills, 0, -30);
  
  // 存活時間
  fill(200, 200, 200);
  textSize(28);
  let survivalTime = floor(gameTime / 60);
  text('Completion Time: ' + survivalTime + 's', 0, 15);
  
  // 評價
  fill(255, 255, 150);
  textSize(32);
  let rating = 'Amazing!';
  if (score >= 1000) rating = 'Legendary!';
  if (score >= 1500) rating = 'Unstoppable!';
  text(rating, 0, 65);
  
  // 返回選單提示
  push();
  let pulseScale = 1 + sin(frameCount * 0.08) * 0.1;
  scale(pulseScale);
  
  fill(100, 255, 255);
  textSize(28);
  text('Click to Return to Menu', 0, 130);
  pop();
  
  // 重玩提示
  fill(150);
  textSize(20);
  text('or Press R to Play Again', 0, 170);
  
  pop();
}

// ========================================
// 輔助函式：重置遊戲
// ========================================
function resetGame() {
  score = 0;
  health = 100;
  gameTime = 0;
  ammo = maxAmmo;
  isReloading = false;
  reloadTime = 0;
  lastShotTime = 0;  // 重置射擊時間
  
  playerX = 0;
  playerY = -50;
  playerZ = 0;
  
  camPan = 0;
  camTilt = 0;
  
  enemies = [];
  bullets = [];
  damageFlash = 0;
  
  // 波次系統初始化
  currentWave = 1;
  enemiesPerWave = 5;
  enemiesKilled = 0;
  waveComplete = false;
  nextWaveDelay = 0;
  totalKills = 0;
  
  // 反饋系統初始化
  feedbackMessages = [];
  comboCount = 0;
  lastKillTime = 0;
  
  // 不生成初始敵人，由波次系統控制
}

// ========================================
// 波次系統：開始下一波
// ========================================
function startNextWave() {
  // 檢查是否已完成所有波次（3關通關）
  if (currentWave >= maxWave) {
    // 進入勝利畫面
    currentState = WIN;
    console.log('恭喜通關！');
    return;
  }
  
  currentWave++;
  enemiesKilled = 0;
  waveComplete = false;
  
  // 每波難度遞增
  enemiesPerWave = 5 + (currentWave - 1) * 3;  // 第1波5個，第2波8個，第3波11個
  
  // 可選：給玩家補充一些資源
  let healthGain = min(20, 100 - health);
  health = min(health + 20, 100);  // 補血但不超過上限
  ammo = maxAmmo;  // 補滿彈藥
  isReloading = false;
  
  // 顯示獎勵訊息
  if (healthGain > 0) {
    addFeedbackMessage('+' + healthGain + ' HP', playerX, playerY - 50, playerZ, color(100, 255, 100));
  }
  addFeedbackMessage('AMMO FULL', playerX, playerY - 80, playerZ, color(255, 200, 100));
}

// ========================================
// 粒子特效系統
// ========================================

// 生成擊中粒子效果
function createHitParticles(x, y, z, baseColor) {
  // 生成 10-15 個粒子
  let particleCount = floor(random(10, 15));
  
  for (let i = 0; i < particleCount; i++) {
    let vx = random(-3, 3);
    let vy = random(-5, -1);  // 向上飛濺
    let vz = random(-3, 3);
    
    // 粒子顏色：基於敵人顏色（血液效果）
    // baseColor 是 { r, g, b } 對象
    let particleColor = color(
      baseColor.r * 0.8,
      baseColor.g * 0.3,
      baseColor.b * 0.3
    );
    
    let size = random(2, 5);
    let life = floor(random(20, 40));
    
    particles.push(new Particle(x, y, z, vx, vy, vz, particleColor, size, life));
  }
}

// 生成死亡爆炸粒子效果
function createDeathParticles(x, y, z, baseColor, size) {
  // 生成更多粒子（20-30 個）
  let particleCount = floor(random(20, 30));
  
  for (let i = 0; i < particleCount; i++) {
    // 更大的爆炸範圍
    let angle = random(TWO_PI);
    let speed = random(3, 8);
    let vx = cos(angle) * speed;
    let vy = random(-8, -2);  // 向上爆炸
    let vz = sin(angle) * speed;
    
    // 混合紅色和原色（更戲劇性）
    let particleColor = color(
      random(150, 255),
      random(0, 100),
      random(0, 50)
    );
    
    let particleSize = random(3, 8);
    let life = floor(random(30, 60));
    
    particles.push(new Particle(x, y, z, vx, vy, vz, particleColor, particleSize, life));
  }
}

// 更新並繪製所有粒子
function updateAndDrawParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    let p = particles[i];
    p.update();
    p.draw();
    
    if (p.isDead()) {
      particles.splice(i, 1);
    }
  }
}

// ========================================
// 反饋訊息系統
// ========================================

// 添加反饋訊息
function addFeedbackMessage(text, x, y, z, col) {
  feedbackMessages.push({
    text: text,
    x: x,
    y: y,
    z: z,
    color: col,
    life: 60,  // 1秒（60幀）
    startY: y
  });
}

// 更新並繪製反饋訊息
function updateAndDrawFeedback() {
  for (let i = feedbackMessages.length - 1; i >= 0; i--) {
    let msg = feedbackMessages[i];
    
    // 更新生命週期
    msg.life--;
    
    // 向上飄動
    msg.y -= 1;
    
    // 移除消失的訊息
    if (msg.life <= 0) {
      feedbackMessages.splice(i, 1);
      continue;
    }
    
    // 繪製訊息
    push();
    translate(msg.x, msg.y, msg.z);
    
    // 讓文字面向相機
    let angleToCamera = atan2(playerX - msg.x, playerZ - msg.z);
    rotateY(angleToCamera);
    
    // 淡出效果
    let alpha = map(msg.life, 0, 60, 0, 255);
    fill(red(msg.color), green(msg.color), blue(msg.color), alpha);
    
    // 文字大小根據類型調整
    if (msg.text.includes('COMBO')) {
      textSize(32);
    } else if (msg.text.includes('HP') || msg.text.includes('彈藥')) {
      textSize(24);
    } else {
      textSize(20);
    }
    
    textAlign(CENTER, CENTER);
    text(msg.text, 0, 0);
    pop();
  }
}

// ========================================
// 輔助函式：發射子彈
// ========================================
function shootBullet() {
  // 檢查射擊冷卻時間
  let currentTime = millis();
  if (currentTime - lastShotTime < shootCooldown) {
    return;  // 冷卻中，無法射擊
  }
  
  // 檢查彈藥和重裝狀態
  if (ammo <= 0 || isReloading) {
    return;  // 沒子彈或正在重裝，無法射擊
  }
  
  let bulletSpeed = 15;
  
  // 子彈從槍口射出（減少偏移量以降低近距離偏差）
  let muzzleOffsetRight = 25;   // 向右偏移（減小以降低偏差）
  let muzzleOffsetDown = 5;     // 向下偏移
  let muzzleOffsetForward = 50; // 向前偏移（減小以降低偏差）
  
  // 計算攝影機的三個方向向量
  // 前方向
  let forwardX = sin(camPan) * cos(camTilt);
  let forwardY = sin(camTilt);
  let forwardZ = -cos(camPan) * cos(camTilt);
  
  // 右方向（水平，不受俯仰角影響）
  let rightX = cos(camPan);
  let rightY = 0;  // 右方向始終水平
  let rightZ = -sin(camPan);
  
  // 下方向（相對於攝影機的垂直方向）
  // 使用叉積計算：down = forward × right
  let downX = forwardY * rightZ - forwardZ * rightY;
  let downY = forwardZ * rightX - forwardX * rightZ;
  let downZ = forwardX * rightY - forwardY * rightX;
  
  // 槍口的世界座標
  let muzzleX = playerX 
    + rightX * muzzleOffsetRight 
    + downX * muzzleOffsetDown 
    + forwardX * muzzleOffsetForward;
    
  let muzzleY = playerY 
    + rightY * muzzleOffsetRight 
    + downY * muzzleOffsetDown 
    + forwardY * muzzleOffsetForward;
    
  let muzzleZ = playerZ 
    + rightZ * muzzleOffsetRight 
    + downZ * muzzleOffsetDown 
    + forwardZ * muzzleOffsetForward;
  
  // 計算準心瞄準的目標點（減小距離以降低近距離偏差）
  let aimDistance = 300;  // 瞄準距離（越小越快向中心靠攏，但太小會影響遠距離精度）
  let aimX = playerX + forwardX * aimDistance;
  let aimY = playerY + forwardY * aimDistance;
  let aimZ = playerZ + forwardZ * aimDistance;
  
  // 計算從槍口到瞄準點的方向向量
  let dirX = aimX - muzzleX;
  let dirY = aimY - muzzleY;
  let dirZ = aimZ - muzzleZ;
  
  // 標準化方向向量
  let dirLength = sqrt(dirX * dirX + dirY * dirY + dirZ * dirZ);
  dirX /= dirLength;
  dirY /= dirLength;
  dirZ /= dirLength;
  
  bullets.push({
    x: muzzleX,
    y: muzzleY,
    z: muzzleZ,
    vx: dirX * bulletSpeed,
    vy: dirY * bulletSpeed,
    vz: dirZ * bulletSpeed,
    life: 120  // 子彈存活時間（幀數）
  });
  
  // 消耗彈藥
  ammo--;
  
  // 記錄射擊時間
  lastShotTime = currentTime;
  
  // 觸發槍口火光
  muzzleFlash = true;
  muzzleFlashTimer = 3;  // 持續 3 幀
  
  // 播放槍聲
  if (soundEnabled) {
    if (soundGunshot && soundGunshot.isLoaded()) {
      // 停止上一次的槍聲（避免重疊）
      if (soundGunshot.isPlaying()) {
        soundGunshot.stop();
      }
      soundGunshot.setVolume(0.5);
      soundGunshot.play();
    } else {
      // 使用合成音效作為備用
      playSynthGunshot();
    }
  }
}

// ========================================
// 輔助函式：合成槍聲音效
// ========================================
function playSynthGunshot() {
  try {
    let osc = new p5.Oscillator('sawtooth');
    osc.freq(150);
    osc.amp(0);
    osc.start();
    
    let env = new p5.Envelope();
    env.setADSR(0.001, 0.1, 0, 0);
    env.setRange(0.3, 0);
    env.play(osc);
    
    setTimeout(() => osc.stop(), 200);
  } catch(e) {
    console.log('合成槍聲錯誤:', e);
  }
}

// ========================================
// 輔助函式：合成擊中音效
// ========================================
function playSynthHit() {
  try {
    let osc = new p5.Oscillator('square');
    osc.freq(800);
    osc.amp(0);
    osc.start();
    
    let env = new p5.Envelope();
    env.setADSR(0.001, 0.05, 0, 0);
    env.setRange(0.2, 0);
    env.play(osc);
    
    setTimeout(() => osc.stop(), 100);
  } catch(e) {
    console.log('合成擊中音效錯誤:', e);
  }
}

// ========================================
// 輔助函式：合成受傷音效
// ========================================
function playSynthHurt() {
  try {
    let osc = new p5.Oscillator('triangle');
    osc.freq(200);
    osc.amp(0);
    osc.start();
    
    let env = new p5.Envelope();
    env.setADSR(0.01, 0.2, 0, 0);
    env.setRange(0.3, 0);
    env.play(osc);
    
    setTimeout(() => osc.stop(), 300);
  } catch(e) {
    console.log('合成受傷音效錯誤:', e);
  }
}

// ========================================
// 輔助函式：重裝彈藥
// ========================================
function reloadAmmo() {
  if (!isReloading && ammo < maxAmmo) {
    isReloading = true;
    reloadTime = 90;  // 1.5 秒 (90 幀)
    
    // 播放重裝音效（音量加大）
    if (soundEnabled) {
      try {
        if (soundReload && soundReload.isLoaded()) {
          soundReload.setVolume(0.9);  // 從 0.75 提高到 0.9
          soundReload.play();
        } else {
          // 合成重裝音效
          let osc = new p5.Oscillator('sine');
          osc.freq(400);
          osc.amp(0);
          osc.start();
          
          let env = new p5.Envelope();
          env.setADSR(0.1, 0.3, 0, 0);
          env.setRange(0.3, 0);  // 音量也加大
          env.play(osc);
          
          setTimeout(() => osc.stop(), 500);
        }
      } catch(e) {
        console.log('重裝音效錯誤:', e);
      }
    }
  }
}

// ========================================
// 輔助函式：更新載入進度（在 draw 中呼叫更可靠）
// ========================================
function updateLoadingProgress() {
  if (loadingProgress < 100) {
    loadingProgress += 3;  // 每幀增加 3%
    if (loadingProgress >= 100) {
      loadingProgress = 100;
    }
  }
}

// ========================================
// 滑鼠點擊事件處理
// ========================================
function mousePressed() {
  // 恢復音頻上下文（解決瀏覽器自動播放限制）
  userStartAudio();
  
  switch(currentState) {
    case LOADING:
      // 點擊跳過載入畫面
      loadingProgress = 100;
      currentState = MENU;
      break;
      
    case MENU:
      // 從選單進入遊戲
      currentState = PLAY;
      resetGame();
      requestPointerLock();
      console.log('遊戲開始！音效已啟動');
      break;
      
    case PLAY:
      // 發射子彈
      shootBullet();
      requestPointerLock();
      break;
      
    case GAMEOVER:
      // 從失敗畫面回到選單
      currentState = MENU;
      break;
      
    case WIN:
      // 從勝利畫面回到選單
      currentState = MENU;
      break;
  }
}

// ========================================
// 滑鼠移動事件處理（第一人稱視角）
// ========================================
function mouseMoved() {
  if (currentState === PLAY) {
    // 更新攝影機角度
    camPan += movedX * mouseSensitivity;
    camTilt += movedY * mouseSensitivity;  // 改成 += (滑鼠往下，視角往下)
    
    // 限制俯仰角度（稍微限制一下，避免看到太下面或太上面）
    camTilt = constrain(camTilt, -PI/3, PI/3);  // 限制在 -60° 到 +60°
  }
}

// ========================================
// 鍵盤按下事件處理
// ========================================
function keyPressed() {
  keys[key] = true;
  
  // P 鍵：測試結束畫面
  if (currentState === PLAY && (key === 'p' || key === 'P')) {
    currentState = GAMEOVER;
    if (soundBGM && soundBGM.isPlaying()) {
      soundBGM.stop();
    }
  }
  
  // R 鍵：重裝彈藥 或 從結束畫面快速重玩
  if (key === 'r' || key === 'R') {
    if (currentState === PLAY) {
      reloadAmmo();
    } else if (currentState === GAMEOVER || currentState === WIN) {
      currentState = PLAY;
      resetGame();
      requestPointerLock();
    }
  }
  
  // M 鍵：切換音效開關
  if (key === 'm' || key === 'M') {
    soundEnabled = !soundEnabled;
    console.log('音效狀態:', soundEnabled ? '開啟' : '關閉');
    
    // 如果關閉音效，停止所有音效
    // if (!soundEnabled) {
    //   if (soundBGM && soundBGM.isPlaying()) {
    //     soundBGM.pause();
    //   }
    // } else {
    //   // 如果在遊戲中且開啟音效，恢復背景音樂
    //   if (currentState === PLAY && soundBGM && !soundBGM.isPlaying()) {
    //     soundBGM.loop();
    //   }
    // }
  }
}

// ========================================
// 鍵盤放開事件處理
// ========================================
function keyReleased() {
  keys[key] = false;
}

// ========================================
// 視窗大小調整事件處理
// ========================================
function windowResized() {
  resizeCanvas(windowWidth, windowHeight);
}
