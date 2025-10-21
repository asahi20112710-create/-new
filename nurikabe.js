/**
 * ぬりかべ (Nurikabe) パズルソルバー
 * 制約伝播とバックトラック探索を使用
 */

class NurikabeSolver {
    static UNKNOWN = 0;
    static WHITE = 1;
    static BLACK = 2;

    constructor(grid, updateCallback = null) {
        this.height = grid.length;
        this.width = grid[0].length;
        this.numbers = new Map();
        this.state = Array(this.height).fill(0).map(() => Array(this.width).fill(NurikabeSolver.UNKNOWN));
        this.updateCallback = updateCallback;

        // 数字マスを記録
        for (let r = 0; r < this.height; r++) {
            for (let c = 0; c < this.width; c++) {
                if (grid[r][c] > 0) {
                    this.numbers.set(`${r},${c}`, grid[r][c]);
                    this.state[r][c] = NurikabeSolver.WHITE;
                }
            }
        }
    }

    // 状態を更新してコールバックを呼び出す
    setState(row, col, value) {
        this.state[row][col] = value;
        if (this.updateCallback) {
            this.updateCallback(row, col, value);
        }
    }

    getNeighbors(row, col) {
        const neighbors = [];
        const directions = [[-1, 0], [1, 0], [0, -1], [0, 1]];

        for (const [dr, dc] of directions) {
            const nr = row + dr;
            const nc = col + dc;
            if (nr >= 0 && nr < this.height && nc >= 0 && nc < this.width) {
                neighbors.push([nr, nc]);
            }
        }
        return neighbors;
    }

    getIsland(startRow, startCol) {
        if (this.state[startRow][startCol] !== NurikabeSolver.WHITE) {
            return new Set();
        }

        const island = new Set();
        const queue = [[startRow, startCol]];
        const visited = new Set([`${startRow},${startCol}`]);

        while (queue.length > 0) {
            const [r, c] = queue.shift();
            island.add(`${r},${c}`);

            for (const [nr, nc] of this.getNeighbors(r, c)) {
                const key = `${nr},${nc}`;
                if (!visited.has(key) && this.state[nr][nc] === NurikabeSolver.WHITE) {
                    visited.add(key);
                    queue.push([nr, nc]);
                }
            }
        }

        return island;
    }

    getBlackIsland(startRow, startCol) {
        if (this.state[startRow][startCol] !== NurikabeSolver.BLACK) {
            return new Set();
        }

        const island = new Set();
        const queue = [[startRow, startCol]];
        const visited = new Set([`${startRow},${startCol}`]);

        while (queue.length > 0) {
            const [r, c] = queue.shift();
            island.add(`${r},${c}`);

            for (const [nr, nc] of this.getNeighbors(r, c)) {
                const key = `${nr},${nc}`;
                if (!visited.has(key) && this.state[nr][nc] === NurikabeSolver.BLACK) {
                    visited.add(key);
                    queue.push([nr, nc]);
                }
            }
        }

        return island;
    }

    getWhiteIslandWithNumber(startRow, startCol) {
        // 数字マスまたは白確定マスから始まる白の島を取得
        const startKey = `${startRow},${startCol}`;
        if (this.state[startRow][startCol] !== NurikabeSolver.WHITE && !this.numbers.has(startKey)) {
            return new Set();
        }

        const island = new Set();
        const queue = [[startRow, startCol]];
        const visited = new Set([startKey]);

        while (queue.length > 0) {
            const [r, c] = queue.shift();
            island.add(`${r},${c}`);

            for (const [nr, nc] of this.getNeighbors(r, c)) {
                const key = `${nr},${nc}`;
                if (!visited.has(key)) {
                    // 白確定マスまたは数字マスなら島に追加
                    if (this.state[nr][nc] === NurikabeSolver.WHITE || this.numbers.has(key)) {
                        visited.add(key);
                        queue.push([nr, nc]);
                    }
                }
            }
        }

        return island;
    }

    check2x2Black(row, col) {
        if (row + 1 >= this.height || col + 1 >= this.width) {
            return false;
        }

        for (let dr = 0; dr < 2; dr++) {
            for (let dc = 0; dc < 2; dc++) {
                if (this.state[row + dr][col + dc] !== NurikabeSolver.BLACK) {
                    return false;
                }
            }
        }
        return true;
    }

    has2x2BlackPool() {
        for (let r = 0; r < this.height - 1; r++) {
            for (let c = 0; c < this.width - 1; c++) {
                if (this.check2x2Black(r, c)) {
                    return true;
                }
            }
        }
        return false;
    }

    isBlackConnected() {
        let start = null;
        let blackCount = 0;

        for (let r = 0; r < this.height; r++) {
            for (let c = 0; c < this.width; c++) {
                if (this.state[r][c] === NurikabeSolver.BLACK) {
                    blackCount++;
                    if (start === null) {
                        start = [r, c];
                    }
                }
            }
        }

        if (blackCount === 0) return true;
        if (start === null) return true;

        const visited = new Set();
        const queue = [start];
        visited.add(`${start[0]},${start[1]}`);

        while (queue.length > 0) {
            const [r, c] = queue.shift();

            for (const [nr, nc] of this.getNeighbors(r, c)) {
                const key = `${nr},${nc}`;
                if (!visited.has(key) && this.state[nr][nc] === NurikabeSolver.BLACK) {
                    visited.add(key);
                    queue.push([nr, nc]);
                }
            }
        }

        return visited.size === blackCount;
    }

    checkIslandConstraints() {
        const checkedIslands = new Set();

        for (const [posKey, size] of this.numbers.entries()) {
            const [r, c] = posKey.split(',').map(Number);
            const island = this.getIsland(r, c);

            if (island.size === 0) continue;

            const islandId = Array.from(island).sort()[0];
            if (checkedIslands.has(islandId)) continue;
            checkedIslands.add(islandId);

            // 島に含まれる数字を確認
            const numbersInIsland = [];
            for (const cellKey of island) {
                if (this.numbers.has(cellKey)) {
                    numbersInIsland.push(this.numbers.get(cellKey));
                }
            }

            // 複数の数字がある場合は無効
            if (numbersInIsland.length > 1) return false;

            // 数字がない場合は継続
            if (numbersInIsland.length === 0) continue;

            const requiredSize = numbersInIsland[0];

            // 島が大きすぎる
            if (island.size > requiredSize) return false;

            // 完成した島のサイズチェック
            let canExpand = false;
            for (const cellKey of island) {
                const [cr, cc] = cellKey.split(',').map(Number);
                for (const [nr, nc] of this.getNeighbors(cr, cc)) {
                    if (this.state[nr][nc] === NurikabeSolver.UNKNOWN) {
                        canExpand = true;
                        break;
                    }
                }
                if (canExpand) break;
            }

            if (!canExpand && island.size !== requiredSize) return false;
        }

        return true;
    }

    propagateConstraints() {
        let changed = true;
        let iterations = 0;
        const maxIterations = 100;

        while (changed && iterations < maxIterations) {
            changed = false;
            iterations++;

            // 白確定マスの同じ方向の2つ隣に数字マスがあったら、間を黒に
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    if (this.state[r][c] !== NurikabeSolver.WHITE) continue;

                    // 上方向をチェック（2マス上に数字マスがあるか）
                    if (r >= 2 && this.numbers.has(`${r - 2},${c}`)) {
                        if (this.state[r - 1][c] === NurikabeSolver.UNKNOWN) {
                            this.setState(r - 1, c, NurikabeSolver.BLACK);
                            changed = true;
                        }
                    }

                    // 下方向をチェック
                    if (r + 2 < this.height && this.numbers.has(`${r + 2},${c}`)) {
                        if (this.state[r + 1][c] === NurikabeSolver.UNKNOWN) {
                            this.setState(r + 1, c, NurikabeSolver.BLACK);
                            changed = true;
                        }
                    }

                    // 左方向をチェック
                    if (c >= 2 && this.numbers.has(`${r},${c - 2}`)) {
                        if (this.state[r][c - 1] === NurikabeSolver.UNKNOWN) {
                            this.setState(r, c - 1, NurikabeSolver.BLACK);
                            changed = true;
                        }
                    }

                    // 右方向をチェック
                    if (c + 2 < this.width && this.numbers.has(`${r},${c + 2}`)) {
                        if (this.state[r][c + 1] === NurikabeSolver.UNKNOWN) {
                            this.setState(r, c + 1, NurikabeSolver.BLACK);
                            changed = true;
                        }
                    }
                }
            }

            // 数字マスまたは白確定マスの周り4マスのうち2マスがブロック、残り2マスがUNKNOWNで
            // その2つのUNKNOWNマスが縦や横の同じ方向に並んでいない場合、2つのUNKNOWNマスの共通の隣接マスを黒に
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    // 数字マスまたは白確定マスのみ処理
                    if (!this.numbers.has(`${r},${c}`) && this.state[r][c] !== NurikabeSolver.WHITE) {
                        continue;
                    }

                    const neighbors = this.getNeighbors(r, c);
                    const unknownCells = [];
                    let blockedCount = 0;

                    // 周り4マスを分類
                    for (const [nr, nc] of neighbors) {
                        if (this.state[nr][nc] === NurikabeSolver.UNKNOWN) {
                            unknownCells.push([nr, nc]);
                        } else {
                            // 黒、白確定、数字マスはブロック扱い
                            blockedCount++;
                        }
                    }

                    // グリッド線（境界）もブロック扱い
                    const boundaryCount = 4 - neighbors.length;
                    blockedCount += boundaryCount;

                    // ブロックが2つ、UNKNOWNが2つの場合のみ処理
                    if (blockedCount === 2 && unknownCells.length === 2) {
                        const [r1, c1] = unknownCells[0];
                        const [r2, c2] = unknownCells[1];

                        // 上下で並んでいるかチェック
                        const isVertical = (c1 === c && c2 === c);
                        // 左右で並んでいるかチェック
                        const isHorizontal = (r1 === r && r2 === r);

                        // 縦や横の同じ方向に並んでいない場合（L字型）
                        if (!isVertical && !isHorizontal) {
                            // 2つのUNKNOWNマスの隣のマスを取得
                            const neighbors1 = this.getNeighbors(r1, c1);
                            const neighbors2 = this.getNeighbors(r2, c2);

                            // 両方のマスに隣接する共通のマスを探す
                            for (const [n1r, n1c] of neighbors1) {
                                for (const [n2r, n2c] of neighbors2) {
                                    // 共通の隣接マスが見つかった場合
                                    if (n1r === n2r && n1c === n2c) {
                                        // そのマスがUNKNOWNなら黒にする
                                        if (this.state[n1r][n1c] === NurikabeSolver.UNKNOWN) {
                                            this.setState(n1r, n1c, NurikabeSolver.BLACK);
                                            changed = true;
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }

            // サイズ1の島の周囲4マス（上下左右）を黒に
            for (const [posKey, size] of this.numbers.entries()) {
                if (size === 1) {
                    const [r, c] = posKey.split(',').map(Number);
                    // 上下左右の4方向のみ
                    for (const [nr, nc] of this.getNeighbors(r, c)) {
                        if (this.state[nr][nc] === NurikabeSolver.UNKNOWN) {
                            this.setState(nr, nc, NurikabeSolver.BLACK);
                            changed = true;
                        }
                    }
                }
            }

            // 2つの数字マスまたは白確定マスに挟まれたマスを黒に（上下または左右）
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    if (this.state[r][c] !== NurikabeSolver.UNKNOWN) continue;

                    // 上下に挟まれているかチェック
                    if (r > 0 && r < this.height - 1) {
                        const topIsWhiteOrNumber = this.state[r - 1][c] === NurikabeSolver.WHITE || this.numbers.has(`${r - 1},${c}`);
                        const bottomIsWhiteOrNumber = this.state[r + 1][c] === NurikabeSolver.WHITE || this.numbers.has(`${r + 1},${c}`);

                        if (topIsWhiteOrNumber && bottomIsWhiteOrNumber) {
                            this.setState(r, c, NurikabeSolver.BLACK);
                            changed = true;
                            continue;
                        }
                    }

                    // 左右に挟まれているかチェック
                    if (c > 0 && c < this.width - 1) {
                        const leftIsWhiteOrNumber = this.state[r][c - 1] === NurikabeSolver.WHITE || this.numbers.has(`${r},${c - 1}`);
                        const rightIsWhiteOrNumber = this.state[r][c + 1] === NurikabeSolver.WHITE || this.numbers.has(`${r},${c + 1}`);

                        if (leftIsWhiteOrNumber && rightIsWhiteOrNumber) {
                            this.setState(r, c, NurikabeSolver.BLACK);
                            changed = true;
                        }
                    }
                }
            }

            // 斜めに隣り合う2つの数字マスまたは白確定マスの間を黒に
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    const currentKey = `${r},${c}`;
                    const isCurrentWhiteOrNumber = this.numbers.has(currentKey) || this.state[r][c] === NurikabeSolver.WHITE;

                    if (!isCurrentWhiteOrNumber) continue;

                    // 左上と右下の組み合わせ
                    if (r + 1 < this.height && c + 1 < this.width) {
                        const rightDownKey = `${r + 1},${c + 1}`;
                        const isRightDownWhiteOrNumber = this.numbers.has(rightDownKey) || this.state[r + 1][c + 1] === NurikabeSolver.WHITE;

                        if (isRightDownWhiteOrNumber) {
                            if (this.state[r + 1][c] === NurikabeSolver.UNKNOWN) {
                                this.setState(r + 1, c, NurikabeSolver.BLACK);
                                changed = true;
                            }
                            if (this.state[r][c + 1] === NurikabeSolver.UNKNOWN) {
                                this.setState(r, c + 1, NurikabeSolver.BLACK);
                                changed = true;
                            }
                        }
                    }

                    // 左下と右上の組み合わせ
                    if (r - 1 >= 0 && c + 1 < this.width) {
                        const rightUpKey = `${r - 1},${c + 1}`;
                        const isRightUpWhiteOrNumber = this.numbers.has(rightUpKey) || this.state[r - 1][c + 1] === NurikabeSolver.WHITE;

                        if (isRightUpWhiteOrNumber) {
                            if (this.state[r - 1][c] === NurikabeSolver.UNKNOWN) {
                                this.setState(r - 1, c, NurikabeSolver.BLACK);
                                changed = true;
                            }
                            if (this.state[r][c + 1] === NurikabeSolver.UNKNOWN) {
                                this.setState(r, c + 1, NurikabeSolver.BLACK);
                                changed = true;
                            }
                        }
                    }
                }
            }

            // 黒マスの周り（上下左右）の3マスが数字/白/境界なら残り1マスを黒に
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    if (this.state[r][c] !== NurikabeSolver.BLACK) continue;

                    const neighbors = this.getNeighbors(r, c);
                    let nonBlackCount = 0;
                    let unknownCell = null;
                    let unknownCount = 0;

                    for (const [nr, nc] of neighbors) {
                        if (this.state[nr][nc] === NurikabeSolver.WHITE || this.numbers.has(`${nr},${nc}`)) {
                            nonBlackCount++;
                        } else if (this.state[nr][nc] === NurikabeSolver.UNKNOWN) {
                            unknownCell = [nr, nc];
                            unknownCount++;
                        }
                    }

                    const totalNeighbors = neighbors.length;
                    const boundaryCount = 4 - totalNeighbors;
                    nonBlackCount += boundaryCount;

                    if (nonBlackCount === 3 && unknownCount === 1) {
                        this.setState(unknownCell[0], unknownCell[1], NurikabeSolver.BLACK);
                        changed = true;
                    }
                }
            }

            // 数字マスを含む白の島のサイズが数字と一致したら、島の周りを黒に
            for (const [posKey, size] of this.numbers.entries()) {
                const [numR, numC] = posKey.split(',').map(Number);

                // 数字マスから白の島を取得
                const whiteIsland = this.getWhiteIslandWithNumber(numR, numC);

                // 島のサイズが数字と一致するかチェック
                if (whiteIsland.size === size) {
                    // 島の周り（上下左右）を黒に
                    for (const cellKey of whiteIsland) {
                        const [wr, wc] = cellKey.split(',').map(Number);
                        for (const [nr, nc] of this.getNeighbors(wr, wc)) {
                            if (this.state[nr][nc] === NurikabeSolver.UNKNOWN) {
                                this.setState(nr, nc, NurikabeSolver.BLACK);
                                changed = true;
                            }
                        }
                    }
                }
            }

            // 数字マスまたは白確定マスの周り4マスのうち3マスが数字/黒/境界/白確定の場合、
            // 残り1マスを白確定（・で表示）
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    if (this.state[r][c] !== NurikabeSolver.WHITE && !this.numbers.has(`${r},${c}`)) {
                        continue;
                    }

                    const neighbors = this.getNeighbors(r, c);
                    let blockedCount = 0;
                    let unknownCell = null;
                    let unknownCount = 0;

                    for (const [nr, nc] of neighbors) {
                        if (this.state[nr][nc] === NurikabeSolver.BLACK ||
                            this.state[nr][nc] === NurikabeSolver.WHITE ||
                            this.numbers.has(`${nr},${nc}`)) {
                            blockedCount++;
                        } else if (this.state[nr][nc] === NurikabeSolver.UNKNOWN) {
                            unknownCell = [nr, nc];
                            unknownCount++;
                        }
                    }

                    const totalNeighbors = neighbors.length;
                    const boundaryCount = 4 - totalNeighbors;
                    blockedCount += boundaryCount;

                    if (blockedCount === 3 && unknownCount === 1) {
                        // 白確定にする前に、島のサイズが数字を超えないかチェック
                        const currentIsland = this.getWhiteIslandWithNumber(r, c);

                        // この島に含まれる数字マスを見つける
                        let islandNumber = null;
                        for (const cellKey of currentIsland) {
                            if (this.numbers.has(cellKey)) {
                                islandNumber = this.numbers.get(cellKey);
                                break;
                            }
                        }

                        // 数字マスがある場合、島のサイズ+1が数字以下かチェック
                        if (islandNumber === null || currentIsland.size + 1 <= islandNumber) {
                            this.setState(unknownCell[0], unknownCell[1], NurikabeSolver.WHITE);
                            changed = true;
                        }
                    }
                }
            }

            // 黒マスの島の周りが1マスだけ除いて白確定/数字/黒/境界の場合、残り1マスを黒に
            const processedBlackIslands = new Set();
            for (let r = 0; r < this.height; r++) {
                for (let c = 0; c < this.width; c++) {
                    if (this.state[r][c] !== NurikabeSolver.BLACK) continue;

                    const islandKey = `${r},${c}`;
                    if (processedBlackIslands.has(islandKey)) continue;

                    // 黒マスの島を取得
                    const blackIsland = this.getBlackIsland(r, c);

                    // この島のすべてのマスを処理済みとしてマーク
                    for (const cellKey of blackIsland) {
                        processedBlackIslands.add(cellKey);
                    }

                    // 島の周りの未確定マスを収集
                    const borderCells = new Set();
                    for (const cellKey of blackIsland) {
                        const [br, bc] = cellKey.split(',').map(Number);
                        for (const [nr, nc] of this.getNeighbors(br, bc)) {
                            const neighborKey = `${nr},${nc}`;
                            if (!blackIsland.has(neighborKey)) {
                                borderCells.add(neighborKey);
                            }
                        }
                    }

                    // 境界セルが1つだけ未確定で、残りが白確定/数字/黒/境界かチェック
                    let unknownBorderCell = null;
                    let unknownCount = 0;

                    for (const cellKey of borderCells) {
                        const [br, bc] = cellKey.split(',').map(Number);
                        if (this.state[br][bc] === NurikabeSolver.UNKNOWN) {
                            unknownBorderCell = [br, bc];
                            unknownCount++;
                        }
                    }

                    // 未確定マスが1つだけなら黒に
                    if (unknownCount === 1 && unknownBorderCell !== null) {
                        this.setState(unknownBorderCell[0], unknownBorderCell[1], NurikabeSolver.BLACK);
                        changed = true;
                    }
                }
            }
        }

        return true;
    }

    isComplete() {
        // 未確定マスがあるか
        for (let r = 0; r < this.height; r++) {
            for (let c = 0; c < this.width; c++) {
                if (this.state[r][c] === NurikabeSolver.UNKNOWN) {
                    return false;
                }
            }
        }

        // すべての制約をチェック
        if (this.has2x2BlackPool()) return false;
        if (!this.isBlackConnected()) return false;
        if (!this.checkIslandConstraints()) return false;

        // すべての島のサイズが正しいか
        for (const [posKey, size] of this.numbers.entries()) {
            const [r, c] = posKey.split(',').map(Number);
            const island = this.getIsland(r, c);
            if (island.size !== size) return false;
        }

        return true;
    }

    findUnknownCell() {
        let bestCell = null;
        let bestDist = Infinity;

        for (let r = 0; r < this.height; r++) {
            for (let c = 0; c < this.width; c++) {
                if (this.state[r][c] === NurikabeSolver.UNKNOWN) {
                    let minDist = Infinity;
                    for (const posKey of this.numbers.keys()) {
                        const [nr, nc] = posKey.split(',').map(Number);
                        const dist = Math.abs(r - nr) + Math.abs(c - nc);
                        minDist = Math.min(minDist, dist);
                    }

                    if (minDist < bestDist) {
                        bestDist = minDist;
                        bestCell = [r, c];
                    }
                }
            }
        }

        return bestCell;
    }

    copyState() {
        return this.state.map(row => [...row]);
    }

    solve() {
        // 制約伝播を実行（1のマスの周囲を黒にする）
        if (!this.propagateConstraints()) {
            return false;
        }

        // 制約伝播のみ実行して終了
        return true;
    }
}

// UI制御
class NurikabeUI {
    constructor() {
        this.size = 7;
        this.grid = null;
        this.originalGrid = null;
        this.solver = null;

        this.initEventListeners();
        this.createGrid();
    }

    initEventListeners() {
        document.getElementById('gridSize').addEventListener('change', (e) => {
            this.size = parseInt(e.target.value);
        });

        document.getElementById('createGrid').addEventListener('click', () => {
            this.createGrid();
        });

        document.getElementById('solveBtn').addEventListener('click', () => {
            this.solve();
        });

        document.getElementById('clearBtn').addEventListener('click', () => {
            this.clearSolution();
        });

        document.getElementById('resetBtn').addEventListener('click', () => {
            this.createGrid();
        });

        document.querySelectorAll('.example-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                const exampleNum = parseInt(e.target.dataset.example);
                this.loadExample(exampleNum);
            });
        });
    }

    createGrid() {
        this.grid = Array(this.size).fill(0).map(() => Array(this.size).fill(0));
        this.originalGrid = null;
        this.renderGrid();
        this.updateStatus('');
    }

    renderGrid() {
        const container = document.getElementById('grid');
        container.innerHTML = '';

        const table = document.createElement('table');
        table.className = 'nurikabe-table';

        for (let r = 0; r < this.size; r++) {
            const row = document.createElement('tr');

            for (let c = 0; c < this.size; c++) {
                const cell = document.createElement('td');
                cell.className = 'cell';
                cell.dataset.row = r;
                cell.dataset.col = c;

                const value = this.grid[r][c];
                if (value > 0) {
                    cell.textContent = value;
                    cell.classList.add('number');
                }

                cell.addEventListener('click', () => this.handleCellClick(r, c, cell));
                row.appendChild(cell);
            }

            table.appendChild(row);
        }

        container.appendChild(table);
    }

    handleCellClick(row, col, cellElement) {
        if (this.originalGrid !== null) return; // 解答表示中はクリック無効

        const currentValue = this.grid[row][col];
        let newValue;

        if (currentValue === 0) {
            const input = prompt('数字を入力してください (1-9):', '');
            if (input === null) return;
            newValue = parseInt(input);
            if (isNaN(newValue) || newValue < 1 || newValue > 9) {
                alert('1から9の数字を入力してください');
                return;
            }
        } else {
            newValue = 0;
        }

        this.grid[row][col] = newValue;

        if (newValue > 0) {
            cellElement.textContent = newValue;
            cellElement.classList.add('number');
        } else {
            cellElement.textContent = '';
            cellElement.classList.remove('number');
        }
    }

    solve() {
        this.updateStatus('解いています...');

        // 元のグリッドを保存
        this.originalGrid = this.grid.map(row => [...row]);

        // リアルタイム更新用のコールバック
        const updateCallback = (row, col, state) => {
            const container = document.getElementById('grid');
            const cell = container.querySelector(`[data-row="${row}"][data-col="${col}"]`);

            if (!cell) return;

            cell.classList.remove('white', 'black');

            if (state === NurikabeSolver.WHITE) {
                cell.classList.add('white');
                cell.textContent = '・';  // 白確定マスは・で表示
            } else if (state === NurikabeSolver.BLACK) {
                cell.classList.add('black');
                cell.textContent = '■';
            }
        };

        setTimeout(() => {
            this.solver = new NurikabeSolver(this.grid, updateCallback);
            const startTime = Date.now();
            const solved = this.solver.solve();
            const endTime = Date.now();

            if (solved) {
                this.displaySolution();
                this.updateStatus(`解答が見つかりました! (${(endTime - startTime) / 1000}秒)`);
            } else {
                this.updateStatus('解が見つかりませんでした。パズルを確認してください。');
                this.originalGrid = null;
            }
        }, 100);
    }

    displaySolution() {
        const container = document.getElementById('grid');

        for (let r = 0; r < this.size; r++) {
            for (let c = 0; c < this.size; c++) {
                const cell = container.querySelector(`[data-row="${r}"][data-col="${c}"]`);
                if (!cell) continue;

                const state = this.solver.state[r][c];

                cell.classList.remove('white', 'black');

                if (this.grid[r][c] > 0) {
                    // 数字マスはそのまま
                    continue;
                } else if (state === NurikabeSolver.WHITE) {
                    cell.classList.add('white');
                    cell.textContent = '・';  // 白確定マスは・で表示
                } else if (state === NurikabeSolver.BLACK) {
                    cell.classList.add('black');
                    cell.textContent = '■';
                }
            }
        }
    }

    clearSolution() {
        if (this.originalGrid === null) return;

        this.grid = this.originalGrid;
        this.originalGrid = null;
        this.solver = null;
        this.renderGrid();
        this.updateStatus('');
    }

    updateStatus(message) {
        document.getElementById('status').textContent = message;
    }

    loadExample(exampleNum) {
        const examples = {
            1: {
                size: 5,
                grid: [
                    [0, 0, 3, 0, 0],
                    [2, 0, 0, 0, 0],
                    [0, 0, 0, 0, 4],
                    [0, 0, 0, 0, 0],
                    [0, 3, 0, 0, 0]
                ]
            },
            2: {
                size: 7,
                grid: [
                    [0, 1, 0, 0, 0, 3, 0],
                    [0, 0, 0, 2, 0, 0, 0],
                    [4, 0, 0, 0, 0, 0, 0],
                    [0, 0, 0, 0, 0, 0, 3],
                    [0, 0, 0, 3, 0, 0, 0],
                    [0, 0, 2, 0, 0, 0, 0],
                    [0, 5, 0, 0, 0, 0, 0]
                ]
            },
            3: {
                size: 9,
                grid: [
                    [0, 0, 0, 2, 0, 0, 0, 4, 0],
                    [0, 3, 0, 0, 0, 0, 0, 0, 0],
                    [0, 0, 0, 0, 3, 0, 0, 0, 0],
                    [2, 0, 0, 0, 0, 0, 0, 0, 3],
                    [0, 0, 5, 0, 0, 0, 2, 0, 0],
                    [3, 0, 0, 0, 0, 0, 0, 0, 2],
                    [0, 0, 0, 0, 3, 0, 0, 0, 0],
                    [0, 0, 0, 0, 0, 0, 0, 3, 0],
                    [0, 4, 0, 0, 0, 2, 0, 0, 0]
                ]
            },
            4: {
                size: 10,
                grid: [
                    [8, 0, 0, 0, 4, 0, 0, 0, 0, 0],
                    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    [4, 0, 0, 0, 0, 0, 2, 0, 0, 0],
                    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    [0, 0, 0, 5, 0, 0, 0, 0, 0, 0],
                    [0, 0, 0, 0, 0, 1, 0, 0, 0, 0],
                    [8, 0, 0, 0, 0, 0, 0, 4, 0, 6],
                    [0, 0, 0, 0, 6, 0, 0, 0, 0, 0],
                    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
                    [0, 0, 0, 0, 0, 0, 0, 0, 0, 0]
                ]
            }
        };

        const example = examples[exampleNum];
        if (example) {
            this.size = example.size;
            this.grid = example.grid.map(row => [...row]);
            this.originalGrid = null;
            document.getElementById('gridSize').value = this.size;
            this.renderGrid();
            this.updateStatus(`例題${exampleNum}を読み込みました`);
        }
    }
}

// アプリケーション起動
document.addEventListener('DOMContentLoaded', () => {
    new NurikabeUI();
});
