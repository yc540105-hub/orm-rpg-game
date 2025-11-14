// game.js

// === 1. データ構造と初期設定 ===
let player = {
    level: 1,
    xp: 0,
    // レベルアップ最速設定 (敵1体でレベルアップ)
    xpToNextLevel: 5, 
    maxHp: 50,
    currentHp: 50,
    baseAttack: 10
};
let enemy = {
    name: 'ワットスライム',
    maxHp: 30,
    currentHp: 30,
    xpValue: 10,
    baseAttack: 5
};
let currentProblem = null;
let timerInterval = null;
let timeStarted = 0;
// 制限時間 15秒設定
const TIME_LIMIT = 15; 
const TOLERANCE = 0.01; 

// === 2. ユーティリティ関数 ===

function drawText(svg, x, y, text, color = '#333', size = 16) {
    const newText = document.createElementNS("http://www.w3.org/2000/svg", 'text');
    newText.setAttribute('x', x);
    newText.setAttribute('y', y);
    newText.setAttribute('font-size', size + 'px'); 
    newText.setAttribute('fill', color);
    newText.setAttribute('text-anchor', 'middle'); 
    newText.textContent = text;
    svg.appendChild(newText);
}

// 回路図描画用のユーティリティ関数
function drawLine(svg, x1, y1, x2, y2, stroke = '#333', strokeWidth = 2) {
    const newLine = document.createElementNS("http://www.w3.org/2000/svg", 'line');
    newLine.setAttribute('x1', x1);
    newLine.setAttribute('y1', y1);
    newLine.setAttribute('x2', x2);
    newLine.setAttribute('y2', y2);
    newLine.setAttribute('stroke', stroke);
    newLine.setAttribute('stroke-width', strokeWidth);
    svg.appendChild(newLine);
}

function drawResistor(svg, x, y, width, height) {
    const rect = document.createElementNS("http://www.w3.org/2000/svg", 'rect');
    rect.setAttribute('x', x);
    rect.setAttribute('y', y);
    rect.setAttribute('width', width);
    rect.setAttribute('height', height);
    rect.setAttribute('stroke', '#333');
    rect.setAttribute('stroke-width', 2);
    rect.setAttribute('fill', 'none');
    svg.appendChild(rect);
}

function drawSource(svg, x, y) {
    drawLine(svg, x, y - 10, x, y + 10, '#333', 2); 
    drawLine(svg, x - 5, y - 5, x + 5, y - 5, '#333', 2); 
    drawLine(svg, x - 5, y + 5, x + 5, y + 5, '#333', 2); 
}


// === 3. Local Storage (データ保存/復元) の関数 (変更なし) ===

function saveGame() {
    const playerData = {
        level: player.level, xp: player.xp, xpToNextLevel: player.xpToNextLevel,
        maxHp: player.maxHp, currentHp: player.currentHp, baseAttack: player.baseAttack
    };
    localStorage.setItem('ohmRpgSaveData', JSON.stringify(playerData));
    document.getElementById('feedback-message').textContent = '⚡️ゲームをセーブしました！';
}

function loadGame() {
    const savedData = localStorage.getItem('ohmRpgSaveData');
    if (savedData) {
        const loadedPlayer = JSON.parse(savedData);
        loadedPlayer.xpToNextLevel = player.xpToNextLevel; 
        Object.assign(player, loadedPlayer);
    }
}

// === 4. UI更新の関数 (変更なし) ===

function updateUI() {
    document.getElementById('player-level').textContent = player.level;
    document.getElementById('player-hp-value').textContent = player.currentHp;
    document.getElementById('player-max-hp').textContent = player.maxHp;
    const playerPercent = (player.currentHp / player.maxHp) * 100;
    document.getElementById('player-hp-fill').style.width = playerPercent + '%';

    document.getElementById('enemy-name-text').textContent = enemy.name;
    document.getElementById('enemy-hp-value').textContent = enemy.currentHp;
    document.getElementById('enemy-max-hp').textContent = enemy.maxHp;
    const enemyPercent = (enemy.currentHp / enemy.maxHp) * 100;
    document.getElementById('enemy-hp-fill').style.width = enemyPercent + '%';
}


// === 5. タイマー関数 (変更なし) ===
let timeRemaining = TIME_LIMIT;

function startTimer() {
    timeRemaining = TIME_LIMIT;
    timeStarted = Date.now();
    const timerDisplay = document.getElementById('timer-display');
    
    if (timerInterval) clearInterval(timerInterval);

    timerInterval = setInterval(() => {
        timeRemaining -= 0.1;
        timerDisplay.textContent = `残り時間: ${Math.max(0, timeRemaining).toFixed(1)}秒`;

        if (timeRemaining <= 0) {
            clearInterval(timerInterval);
            timeRemaining = 0;
            processDamage({
                result: 'INCORRECT', damageToEnemy: 0, damageToPlayer: enemy.baseAttack,
                message: '時間切れ！敵の反撃を受けた！'
            });
            setTimeout(startNewRound, 2000);
        }
    }, 100);
}

function stopTimer() {
    clearInterval(timerInterval);
    return (Date.now() - timeStarted) / 1000;
}


// === 6. 問題生成と描画ロジック ===

function generateProblem(level) {
    const TYPES = ['SIMPLE', 'SERIES', 'PARALLEL'];
    // 単一回路の出現確率を高く維持
    const TYPE = (Math.random() < 0.6) ? 'SIMPLE' : TYPES[Math.floor(Math.random() * 3)];
    
    const MinVal = 2; 
    const MaxVal = 10; 
    
    // R1_rand, R2_rand を生成し、各問題タイプで適切な変数に割り当てる
    let R1_rand = Math.floor(Math.random() * (MaxVal - MinVal + 1)) + MinVal; 
    let R2_rand = Math.floor(Math.random() * (MaxVal - MinVal + 1)) + MinVal; 
    
    let R_total, V, I, correctAnswer, target, unit, displayValues;
    let R1, R2; // 回路に表示される最終的な抵抗値

    if (TYPE === 'SERIES') {
        // 直列抵抗値はランダム値を使用し、合成抵抗は足し算で計算
        R1 = R1_rand;
        R2 = R2_rand;
        R_total = R1 + R2; // R_total = R1 + R2 (正しく直列計算)

        I = Math.floor(Math.random() * 4) + 2; 
        V = I * R_total; 

        const TARGETS = ['V', 'I', 'R_total'];
        target = TARGETS[Math.floor(Math.random() * TARGETS.length)];
        
        if (target === 'V') { correctAnswer = V; unit = 'V'; }
        else if (target === 'I') { correctAnswer = I; unit = 'A'; }
        else { correctAnswer = R_total; unit = 'Ω'; target = 'R_total'; }

        displayValues = { type: '直列', R1: R1, R2: R2, V: V, I: I, R_total: R_total };

    } else if (TYPE === 'PARALLEL') {
        // 並列抵抗値は計算しやすいペアを使用
        const easyPairs = [
            { r1: 6, r2: 3 }, { r1: 12, r2: 4 }, { r1: 10, r2: 10 }, 
            { r1: 8, r2: 8 }, { r1: 15, r2: 10 },
        ];
        
        let pair = easyPairs[Math.floor(Math.random() * easyPairs.length)];
        R1 = pair.r1;
        R2 = pair.r2;

        R_total = (R1 * R2) / (R1 + R2); // R_total = (R1 * R2) / (R1 + R2) (正しく並列計算)
        I = Math.floor(Math.random() * 4) + 2; 
        V = I * R_total; 

        const TARGETS = ['V', 'I', 'R_total'];
        target = TARGETS[Math.floor(Math.random() * TARGETS.length)];

        if (target === 'V') { correctAnswer = V; unit = 'V'; }
        else if (target === 'I') { correctAnswer = I; unit = 'A'; }
        else { correctAnswer = R_total; unit = 'Ω'; target = 'R_total'; }

        displayValues = { type: '並列', R1: R1, R2: R2, V: V, I: I, R_total: R_total };
        

    } else { // TYPE === 'SIMPLE' (単一抵抗)
        
        const TARGETS = ['V', 'I', 'R'];
        target = TARGETS[Math.floor(Math.random() * TARGETS.length)];
        
        let R_val = R1_rand; 
        let I_val = R2_rand; 
        let V_val = R_val * I_val; 
        
        // 小数を含む問題も生成
        if (Math.random() < 0.5) {
            if (Math.random() < 0.5) { R_val += 0.5; } else { I_val += 0.5; }
            V_val = R_val * I_val;
        }

        // 全て小数点第2位まで丸める
        R_val = Math.round(R_val * 100) / 100;
        I_val = Math.round(I_val * 100) / 100;
        V_val = Math.round(V_val * 100) / 100;
        
        // ターゲットに基づいて表示値と正解を設定
        if (target === 'V') { 
            correctAnswer = V_val; 
            unit = 'V'; V = null; I = I_val; R = R_val;
        } else if (target === 'I') { 
            correctAnswer = I_val; 
            unit = 'A'; V = V_val; I = null; R = R_val;
        } else { // target === 'R'
            correctAnswer = R_val; 
            unit = 'Ω'; V = V_val; I = I_val; R = null;
        }

        displayValues = { type: '単一', V: V, I: I, R: R };
    }

    // 最終的な正解を小数点第2位に丸める (浮動小数点誤差吸収)
    correctAnswer = Math.round(correctAnswer * 100) / 100;

    return {
        type: TYPE,
        target: target,
        correctAnswer: correctAnswer,
        unit: unit,
        display: displayValues
    };
}


function drawSimpleCircuit(problem) {
    const svg = document.getElementById('circuit-svg');
    svg.innerHTML = ''; 
    const W = 400; const H = 200; 
    
    const TYPE = problem.type;
    const target = problem.target;
    const values = problem.display;
    
    // タイトル
    drawText(svg, W / 2, 20, "--- 回路図問題 ---", '#333', 18);

    // 単一抵抗回路の描画
    if (TYPE === 'SIMPLE') {
        const x_start = 50; const y_start = 70;
        const x_end = W - 50;
        const y_end = H - 50;

        drawLine(svg, x_start, y_start, x_end, y_start); 
        drawLine(svg, x_end, y_start, x_end, y_end); 
        drawLine(svg, x_end, y_end, x_start, y_end); 
        drawLine(svg, x_start, y_end, x_start, y_start); 

        drawSource(svg, x_start, (y_start + y_end) / 2);
        
        drawText(svg, x_start - 30, (y_start + y_end) / 2, 
            target === 'V' ? 'V: ?' : 'V: ' + values.V + 'V', target === 'V' ? 'red' : '#333', 14);

        drawResistor(svg, W / 2 - 20, y_start - 10, 40, 20);
        
        // Rがnullの場合は表示しない
        drawText(svg, W / 2, y_start - 20, 
            target === 'R' ? 'R: ?' : 'R: ' + values.R + 'Ω', target === 'R' ? 'red' : '#333', 14);

        drawText(svg, W / 2, y_end + 20, 
            target === 'I' ? 'I: ?' : 'I: ' + values.I + 'A', target === 'I' ? 'red' : '#333', 14);


    // 直列回路の描画ロジック
    } else if (TYPE === 'SERIES') {
        const x_start = 30; const y_start = 70;
        const x_end = W - 30;
        const y_end = H - 50;

        drawLine(svg, x_start, y_start, x_end, y_start); 
        drawLine(svg, x_end, y_start, x_end, y_end); 
        drawLine(svg, x_end, y_end, x_start, y_end); 
        drawLine(svg, x_start, y_end, x_start, y_start); 

        drawSource(svg, x_start, (y_start + y_end) / 2);

        drawResistor(svg, x_start + 70, y_start - 10, 40, 20);
        drawText(svg, x_start + 90, y_start - 20, `R1: ${values.R1}Ω`);

        drawResistor(svg, x_end - 110, y_start - 10, 40, 20);
        drawText(svg, x_end - 90, y_start - 20, `R2: ${values.R2}Ω`);

        drawText(svg, x_start - 20, y_start - 20, 
            target === 'V' ? 'V: ?' : `V: ${values.V}V`, target === 'V' ? 'red' : '#333');
        drawText(svg, W / 2, y_end + 20, 
            target === 'I' ? 'I: ?' : `I: ${values.I}A`, target === 'I' ? 'red' : '#333');
        drawText(svg, W / 2, 45, 
            target === 'R_total' ? 'R合成: ?' : `R合成: ${values.R_total}Ω`, target === 'R_total' ? 'red' : '#333');


    // 並列回路の描画ロジック
    } else if (TYPE === 'PARALLEL') {
        const x_L = 80; const x_R = W - 80; 
        const y_Top = 50; const y_Mid = H / 2; const y_Bot = H - 50; 

        drawSource(svg, x_L, y_Mid);
        
        drawText(svg, x_L - 30, y_Mid, 
            target === 'V' ? 'V: ?' : `V: ${values.V}V`, target === 'V' ? 'red' : '#333');

        drawLine(svg, x_L, y_Top, x_L, y_Bot); 
        drawLine(svg, x_R, y_Top, x_R, y_Bot); 
        
        drawLine(svg, x_L, y_Top, x_R, y_Top); 
        drawResistor(svg, W / 2 - 20, y_Top - 10, 40, 20);
        drawText(svg, W / 2, y_Top - 20, `R1: ${values.R1}Ω`);

        drawLine(svg, x_L, y_Bot, x_R, y_Bot); 
        drawResistor(svg, W / 2 - 20, y_Bot - 10, 40, 20);
        drawText(svg, W / 2, y_Bot + 20, `R2: ${values.R2}Ω`);
        
        drawText(svg, x_R + 30, y_Mid - 20, 
            target === 'I' ? 'I: ?' : `I: ${values.I}A`, target === 'I' ? 'red' : '#333');
        drawText(svg, x_R + 30, y_Mid + 20, 
            target === 'R_total' ? 'R合成: ?' : `R合成: ${values.R_total}Ω`, target === 'R_total' ? 'red' : '#333');

    } 
    
    // ★★★ 修正箇所: 求められた単位を回答フォームに設定し、単位間違いを防ぐ ★★★
    document.getElementById('answer-unit').value = problem.unit;

    document.getElementById('feedback-message').textContent = 
        `⚡️目標: ${problem.target.replace('_total', '合成')} の値を入力してください。`;
} 


// === 7. 戦闘/ダメージ処理ロジック (変更なし) ===

function checkAnswerAndCalculateDamage(problem, userInput, timeTaken) {
    const isCorrect = Math.abs(problem.correctAnswer - parseFloat(userInput)) <= TOLERANCE;
    const CRITICAL_TIME = 3; 
    const isUnitCorrect = document.getElementById('answer-unit').value === problem.unit;

    if (isCorrect && isUnitCorrect) {
        let speedMultiplier = (timeTaken <= CRITICAL_TIME) ? 1.5 : 1.0;
        const damageDealt = Math.round(player.baseAttack * speedMultiplier);
        return {
            result: 'CORRECT', damageToEnemy: damageDealt, damageToPlayer: 0,
            message: (speedMultiplier > 1.0) ? 'クリティカルヒット！' : '正解！敵にダメージ！'
        };
    } else {
        let message = '不正解！敵の電気ショックを受けた！';
        if (isCorrect && !isUnitCorrect) { message = '数値は合っていますが、単位が違います！敵の反撃を受けました。'; }
        return {
            result: 'INCORRECT', damageToEnemy: 0, damageToPlayer: enemy.baseAttack, message: message
        };
    }
}

function processDamage(combatResult) {
    document.getElementById('feedback-message').textContent = combatResult.message;
    
    player.currentHp -= combatResult.damageToPlayer;
    enemy.currentHp -= combatResult.damageToEnemy;
    
    player.currentHp = Math.max(0, player.currentHp);
    enemy.currentHp = Math.max(0, enemy.currentHp);

    updateUI(); 
    
    if (player.currentHp <= 0) { alert('ゲームオーバー...'); } 
    else if (enemy.currentHp <= 0) { alert('勝利！次の敵を呼ぶ！'); handleEnemyDefeated(); } 
    else if (combatResult.result === 'CORRECT') { setTimeout(startNewRound, 1000); }
}

function handleEnemyDefeated() {
    player.xp += enemy.xpValue;
    
    while (player.xp >= player.xpToNextLevel) {
        alert('レベルアップしました！');
        player.level += 1;
        player.currentHp = player.maxHp;
        player.xp -= player.xpToNextLevel; 
    }

    enemy.currentHp = enemy.maxHp; 
    setTimeout(startNewRound, 2000);
}


// === 8. メインゲームサイクルと初期化 (変更なし) ===

function startNewRound() {
    document.getElementById('user-answer').value = '';

    currentProblem = generateProblem(player.level); 
    drawSimpleCircuit(currentProblem);             
    
    startTimer();             
}

function handleSubmit() {
    if (!currentProblem) return;

    const timeTaken = stopTimer(); 
    const userInput = document.getElementById('user-answer').value;
    
    if (userInput === "" || isNaN(parseFloat(userInput))) {
        document.getElementById('feedback-message').textContent = "有効な数値を入力してください。";
        startTimer(); 
        return; 
    }
    
    const combatResult = checkAnswerAndCalculateDamage(currentProblem, userInput, timeTaken);
    
    processDamage(combatResult);
}


// ページ読み込み時に実行
document.addEventListener('DOMContentLoaded', () => {
    loadGame(); 
    
    document.getElementById('submit-answer').addEventListener('click', handleSubmit);
    document.getElementById('save-button').addEventListener('click', saveGame);
    
    updateUI();
    startNewRound();
});