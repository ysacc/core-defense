INSERT INTO shop_items (slug,title,price,published,kind,description)
VALUES ('sudoku-hint','Ayuda casual de Sudoku',30,true,'casual',
  'Revela una pista por tablero. Los tableros con ayuda no cuentan para el récord personal.')
ON CONFLICT (slug) DO NOTHING;
