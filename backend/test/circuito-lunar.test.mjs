import test from 'node:test';
import assert from 'node:assert/strict';
import { puzzle, toggle } from '../../juegos/circuito-lunar/engine.mjs';

test('a press toggles orthogonal neighbors and can be undone',()=>{
  const blank=Array(25).fill(false);
  const pressed=toggle(blank,5,0);
  assert.deepEqual(pressed.flatMap((lit,i)=>lit?[i]:[]),[0,1,5]);
  assert.deepEqual(toggle(pressed,5,0),blank);
  assert.deepEqual(toggle(blank,5,12).flatMap((lit,i)=>lit?[i]:[]),[7,11,12,13,17]);
});
test('daily puzzles are deterministic and all practice sizes are solvable',()=>{
  for(const size of [4,5,6]){
    for(let i=1;i<=40;i++){
      const key='board-'+i;
      const {board,scramble}=puzzle(size,key);
      assert.equal(board.length,size*size);
      assert.equal(board.some(Boolean),true);
      assert.deepEqual(board,puzzle(size,key).board);
      assert.equal(scramble.reduce((state,index)=>toggle(state,size,index),board).some(Boolean),false);
    }
  }
  assert.notDeepEqual(puzzle(5,'2026-12-04').board,puzzle(5,'2026-12-05').board);
  assert.throws(()=>puzzle(3,'x'),RangeError);
});
