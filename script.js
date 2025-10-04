// Простий Сапер з jQuery
// Коментарі українською, трохи покращена поведінка кнопки-смайлика
$(function(){
  // --- jQuery елементи інтерфейсу ---
  const $board = $('#board');
  const $rows = $('#rows');
  const $cols = $('#cols');
  const $mines = $('#mines');
  const $newGame = $('#newGame'); // кнопка-смайлик
  const $mineCount = $('#mineCount');
  const $timer = $('#timer');

  // --- внутрішній стан гри ---
  let rows, cols, mineTotal;
  // board[r][c] = { mine: boolean, revealed: boolean, flagged: boolean, adj: number }
  let board = [];
  let firstClick = true; // відкладене розміщення мін до першого кліку
  let timerInterval = null;
  let seconds = 0;
  let remainingFlags = 0;
  let revealedCount = 0;

  // Ініціалізація/перезапуск гри — будує чисте поле
  function init(){
    rows = parseInt($rows.val(),10);
    cols = parseInt($cols.val(),10);
    // Не більше, ніж клітинок-1
    mineTotal = Math.min(parseInt($mines.val(),10), rows*cols-1);
    remainingFlags = mineTotal;
    $mineCount.text('Мін: '+remainingFlags);

    // Скидаємо таймер і лічильники
    seconds = 0;
    $timer.text('Час: 0');
    firstClick = true;
    revealedCount = 0;
  stopTimer();
  $newGame.text('Нова гра'); // повернути кнопку у початковий стан
  $newGame.removeClass('in-progress win lose').addClass('start');

    // Побудова внутрішньої матриці поля
    board = [];
    for(let r=0;r<rows;r++){
      const row = [];
      for(let c=0;c<cols;c++){
        row.push({mine:false,revealed:false,flagged:false,adj:0});
      }
      board.push(row);
    }

    renderBoard();
  }

  // Побудова DOM-сітки поля відповідно до розмірів
  function renderBoard(){
    $board.empty();
    // CSS grid колонки — одна колонка на клітинку
    $board.css({
      'grid-template-columns': `repeat(${cols}, 32px)`,
    });

    for(let r=0;r<rows;r++){
      for(let c=0;c<cols;c++){
        // data-r / data-c зручні для читання координат у обробниках
        const $cell = $('<div tabIndex="0" class="cell" data-r="'+r+'" data-c="'+c+'"></div>');
        $board.append($cell);
      }
    }

    // Невелика адаптація для мобільних ширин
    if(window.innerWidth <= 480){
      $board.find('.cell').css({width:'28px',height:'28px'});
      $board.css({'grid-template-columns': `repeat(${cols}, 28px)`});
    }
  }

  // Розставляє міни після першого кліку — гарантує безпеку в районі першого кліку
  function placeMines(firstR, firstC){
    let placed = 0;
    const forbidden = new Set();
    // Позначаємо першу клітинку та її сусідів як заборонені для мін
    for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){
      const rr = firstR+dr, cc = firstC+dc;
      if(rr>=0 && rr<rows && cc>=0 && cc<cols) forbidden.add(rr+','+cc);
    }

    // Випадкове розташування мін поки не досягнемо потрібної кількості
    while(placed < mineTotal){
      const r = Math.floor(Math.random()*rows);
      const c = Math.floor(Math.random()*cols);
      if(forbidden.has(r+','+c)) continue;
      if(board[r][c].mine) continue;
      board[r][c].mine = true;
      placed++;
    }

    // Обчислення кількості суміжних мін для кожної клітинки
    for(let r=0;r<rows;r++){
      for(let c=0;c<cols;c++){
        let adj = 0;
        for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){
          if(dr===0 && dc===0) continue;
          const rr = r+dr, cc = c+dc;
          if(rr>=0 && rr<rows && cc>=0 && cc<cols && board[rr][cc].mine) adj++;
        }
        board[r][c].adj = adj;
      }
    }
  }

  // Таймер: старт/стоп
  function startTimer(){
    if(timerInterval) return;
    timerInterval = setInterval(()=>{
      seconds++;
      $timer.text('Час: '+seconds);
    },1000);
  }
  function stopTimer(){
    if(timerInterval) clearInterval(timerInterval);
    timerInterval = null;
  }

  // Відкрити клітинку (рекурсивно відкриває порожні суміжні клітинки)
  function revealCell(r,c){
    const cell = board[r][c];
    if(cell.revealed || cell.flagged) return; // якщо вже відкрито або стоїть прапорець — нічого не робимо
    cell.revealed = true;
    revealedCount++;

    const $cell = $board.find('.cell[data-r="'+r+'"][data-c="'+c+'"]');
    $cell.addClass('revealed');

    // Якщо міна — показуємо і завершуємо гру
    if(cell.mine){
      $cell.addClass('mine').text('💣');
      $newGame.text('Гру програно'); // позначити поразку
      $newGame.removeClass('in-progress start').addClass('lose');
      gameOver(false);
      return;
    }

    // Якщо є сусідні міни — показуємо число
    if(cell.adj > 0){
      $cell.text(cell.adj).addClass('number-'+cell.adj);
    } else {
      // Інакше — flood-fill відкриття сусідів
      for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){
        const rr = r+dr, cc = c+dc;
        if(rr>=0 && rr<rows && cc>=0 && cc<cols) revealCell(rr,cc);
      }
    }

    // Перевірка на перемогу: відкриті всі не-міни
    if(revealedCount === rows*cols - mineTotal){
      gameOver(true);
    }
  }

  // Завершення гри — показати всі міни та повідомлення
  function gameOver(won){
    stopTimer();
    // Відобразити всі міни
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const cell = board[r][c];
      const $cell = $board.find('.cell[data-r="'+r+'"][data-c="'+c+'"]');
      if(cell.mine){
        $cell.addClass('revealed');
        if(!cell.flagged) $cell.addClass('mine').text('💣');
      }
    }

    // Затримка невелика, щоб DOM оновився перед alert
    setTimeout(()=>{
      if(won){
        $newGame.text('Ви виграли');
        $newGame.removeClass('in-progress start').addClass('win');
        alert('Вітаю! Ви виграли! Час: '+seconds+' с');
      } else {
        $newGame.text('Гру програно');
        $newGame.removeClass('in-progress start').addClass('lose');
        alert('Гаразд, програли. Спробуйте ще раз.');
      }
    },50);
  }

  // Поставити/зняти прапорець
  function toggleFlag(r,c,$el){
    const cell = board[r][c];
    if(cell.revealed) return; // не можна ставити прапорець на відкриту клітинку
    if(cell.flagged){
      cell.flagged = false;
      $el.removeClass('flagged').text('');
      remainingFlags++;
    } else {
      if(remainingFlags<=0) return; // якщо прапорців немає — нічого не робимо
      cell.flagged = true;
      $el.addClass('flagged').text('🚩');
      remainingFlags--;
    }
    $mineCount.text('Мін: '+remainingFlags);
  }

  // --- події ---
  // Правий клік — прапорець
  $board.on('contextmenu', '.cell', function(e){
    e.preventDefault();
    const r = parseInt($(this).attr('data-r')),
          c = parseInt($(this).attr('data-c'));
    toggleFlag(r,c,$(this));
  });

  // Лівий клік — відкриття клітинки. Після першого кліку розставляємо міни і запускаємо таймер
  $board.on('click', '.cell', function(e){
    const r = parseInt($(this).attr('data-r')),
          c = parseInt($(this).attr('data-c'));
    if(firstClick){
      placeMines(r,c);
      firstClick = false;
      startTimer();
      $newGame.text('Гра...'); // гра почалася — позначка стану
      $newGame.removeClass('start win lose').addClass('in-progress');
    }
    revealCell(r,c);
  });

  // Кнопка-смайлик — перезапуск гри
  $newGame.on('click', function(){
    init();
  });

  // initial
  init();

});
