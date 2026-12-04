import { test, expect } from '@playwright/test';

const controls = {
  overdrive: ['#start','#phase',/COMBATE/],
  'zombie-siege': ['#start','#phase',/OLEADA|COMBATE|BATALLA/i],
  'chess-pro': ['#undo','#board',64],
  '2048': ['#play .controls button','#play .tile',16],
  memoria: ['#play .tile','#play .tile',16],
  'tres-en-raya': ['#play .tile','#play .tile',9],
  buscaminas: ['#play .mine','#play .mine',81],
  snake: ['#play .controls button','#play canvas',1],
  sudoku: ['#new','#board button',81],
  'block-puzzle': ['#area .cell','#area .cell',64],
  solitaire: ['#area button','#area button',null],
  'merge-monsters': ['#area .cell','#area .cell',16],
  'idle-business': ['#area button','#area button',6],
  'word-search': ['#area .cell','#area .cell',100],
  'space-survivor': ['#new','#area canvas',1],
};
const framed=new Set(['overdrive','zombie-siege','chess-pro']);
for (const [slug,[control,target,expected]] of Object.entries(controls)) {
  test(slug+' loads and accepts game input',async({page})=>{
    const errors=[];
    page.on('pageerror',error=>errors.push(error.message));
    await page.goto('/juegos/'+slug+'/');
    await expect(page.locator('.nexus-game-tools')).toBeVisible();
    await page.getByText('Guía rápida',{exact:true}).click();
    await expect(page.locator('.nexus-game-tools details').first().locator('p')).toBeVisible();
    const game=framed.has(slug)?page.frameLocator('iframe'):page;
    if(slug==='chess-pro'){
      const squares=game.locator('#board').locator(':scope > *');
      await expect(squares).toHaveCount(64);
      await squares.nth(48).click();
      await squares.nth(40).click();
      await game.locator(control).click();
      await expect(squares).toHaveCount(64);
    } else {
      await game.locator(control).first().click();
      const result=game.locator(target);
      if (expected instanceof RegExp) await expect(result).toHaveText(expected);
      else if(expected!==null)await expect(result).toHaveCount(expected);
      else await expect(result.first()).toBeVisible();
    }
    expect(errors).toEqual([]);
  });
}
