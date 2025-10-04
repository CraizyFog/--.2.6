// Простий Сапер з jQuery
$(function(){
  const $board = $('#board');
  const $rows = $('#rows');
  const $cols = $('#cols');
  const $mines = $('#mines');
  const $newGame = $('#newGame');
  const $mineCount = $('#mineCount');
  const $timer = $('#timer');

  let rows, cols, mineTotal;
  let board = []; // {mine:boolean, revealed:boolean, flagged:boolean, adj:number}
  let firstClick = true;
  let timerInterval = null;
  let seconds = 0;
  let remainingFlags = 0;
  let revealedCount = 0;

  function init(){
    rows = parseInt($rows.val(),10);
    cols = parseInt($cols.val(),10);
    mineTotal = Math.min(parseInt($mines.val(),10), rows*cols-1);
    remainingFlags = mineTotal;
    $mineCount.text('Мін: '+remainingFlags);
    seconds = 0;
    $timer.text('Час: 0');
    firstClick = true;
    revealedCount = 0;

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

  function renderBoard(){
    $board.empty();
    $board.css({
      'grid-template-columns': `repeat(${cols}, 32px)`,
    });

    for(let r=0;r<rows;r++){
      for(let c=0;c<cols;c++){
        const $cell = $('<div tabIndex="0" class="cell" data-r="'+r+'" data-c="'+c+'"></div>');
        $board.append($cell);
      }
    }

    // adjust small screens
    if(window.innerWidth <= 480){
      $board.find('.cell').css({width:'28px',height:'28px'});
      $board.css({'grid-template-columns': `repeat(${cols}, 28px)`});
    }
  }

  function placeMines(firstR, firstC){
    // place mines avoiding first click and its neighbors
    let placed = 0;
    const forbidden = new Set();
    for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){
      const rr = firstR+dr, cc = firstC+dc;
      if(rr>=0 && rr<rows && cc>=0 && cc<cols) forbidden.add(rr+','+cc);
    }

    while(placed < mineTotal){
      const r = Math.floor(Math.random()*rows);
      const c = Math.floor(Math.random()*cols);
      if(forbidden.has(r+','+c)) continue;
      if(board[r][c].mine) continue;
      board[r][c].mine = true;
      placed++;
    }

    // compute adj counts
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

  function revealCell(r,c){
    const cell = board[r][c];
    if(cell.revealed || cell.flagged) return;
    cell.revealed = true;
    revealedCount++;

    const $cell = $board.find('.cell[data-r="'+r+'"][data-c="'+c+'"]');
    $cell.addClass('revealed');

    if(cell.mine){
      $cell.addClass('mine').text('💣');
      gameOver(false);
      return;
    }

    if(cell.adj > 0){
      $cell.text(cell.adj).addClass('number-'+cell.adj);
    } else {
      // flood fill
      for(let dr=-1;dr<=1;dr++) for(let dc=-1;dc<=1;dc++){
        const rr = r+dr, cc = c+dc;
        if(rr>=0 && rr<rows && cc>=0 && cc<cols) revealCell(rr,cc);
      }
    }

    // win check
    if(revealedCount === rows*cols - mineTotal){
      gameOver(true);
    }
  }

  function gameOver(won){
    stopTimer();
    // reveal all mines
    for(let r=0;r<rows;r++) for(let c=0;c<cols;c++){
      const cell = board[r][c];
      const $cell = $board.find('.cell[data-r="'+r+'"][data-c="'+c+'"]');
      if(cell.mine){
        $cell.addClass('revealed');
        if(!cell.flagged) $cell.addClass('mine').text('💣');
      }
    }

    setTimeout(()=>{
      if(won) alert('Вітаю! Ви виграли! Час: '+seconds+' с');
      else alert('Гаразд, програли. Спробуйте ще раз.');
    },50);
  }

  function toggleFlag(r,c,$el){
    const cell = board[r][c];
    if(cell.revealed) return;
    if(cell.flagged){
      cell.flagged = false;
      $el.removeClass('flagged').text('');
      remainingFlags++;
    } else {
      if(remainingFlags<=0) return;
      cell.flagged = true;
      $el.addClass('flagged').text('🚩');
      remainingFlags--;
    }
    $mineCount.text('Мін: '+remainingFlags);
  }

  // events
  $board.on('contextmenu', '.cell', function(e){
    e.preventDefault();
    const r = parseInt($(this).attr('data-r')),
          c = parseInt($(this).attr('data-c'));
    toggleFlag(r,c,$(this));
  });

  $board.on('click', '.cell', function(e){
    const r = parseInt($(this).attr('data-r')),
          c = parseInt($(this).attr('data-c'));
    if(firstClick){
      placeMines(r,c);
      firstClick = false;
      startTimer();
    }
    revealCell(r,c);
  });

  $newGame.on('click', function(){
    init();
  });

  // initial
  init();

});
