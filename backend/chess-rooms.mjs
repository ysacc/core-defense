import { one, transaction } from './db.mjs';
import { apply, initialBoard, legal, opp } from '../chess-pro/rules.mjs';

export function installChessRooms({pool,route,authenticate,object,fail}) {
  const params={id:{type:'string',pattern:'^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$'}};
  const table='SELECT * FROM chess_rooms WHERE id=$1 AND expires_at>now()';
  const state=(room,profile)=>({
    id:room.id,side:room.white===profile?'w':'b',ready:Boolean(room.black),
    board:room.board,turn:room.turn,version:room.version,lastMove:room.last_move,
  });
  function participant(room,profile) {
    if(!room||(room.white!==profile&&room.black!==profile))fail(404,'chess_room_not_found');
  }
  route('POST','/api/chess/rooms',authenticate,null,null,req=>transaction(pool,async db=>{
    await db.query('SELECT id FROM profiles WHERE id=$1 FOR UPDATE',[req.profile]);
    if((await one(db,'SELECT count(*)::int AS total FROM chess_rooms WHERE white=$1 AND expires_at>now()',[req.profile])).total>=3)
      fail(429,'chess_room_limit');
    const room=await one(db,'INSERT INTO chess_rooms(white,board) VALUES ($1,$2) RETURNING *',
      [req.profile,JSON.stringify(initialBoard())]);
    return state(room,req.profile);
  }));
  route('GET','/api/chess/rooms/:id',authenticate,params,null,async req=>{
    const room=await one(pool,table,[req.params.id]);
    participant(room,req.profile);
    return state(room,req.profile);
  });
  route('POST','/api/chess/rooms/:id/join',authenticate,params,null,req=>transaction(pool,async db=>{
    let room=await one(db,table+' FOR UPDATE',[req.params.id]);
    if(!room)fail(404,'chess_room_not_found');
    if(room.white===req.profile||room.black===req.profile)return state(room,req.profile);
    if(room.black)fail(409,'chess_room_full');
    room=await one(db,'UPDATE chess_rooms SET black=$2 WHERE id=$1 RETURNING *',[room.id,req.profile]);
    return state(room,req.profile);
  }));
  route('PUT','/api/chess/rooms/:id/move',authenticate,params,object({
    version:{type:'integer',minimum:0,maximum:10000},
    move:{type:'array',minItems:4,maxItems:4,items:{type:'integer',minimum:0,maximum:7}},
  }),req=>transaction(pool,async db=>{
    const room=await one(db,table+' FOR UPDATE',[req.params.id]);
    participant(room,req.profile);
    const {move,version}=req.body;
    if(!room.black||version!==room.version||room.turn!==state(room,req.profile).side||room.version>=10000)
      fail(409,'chess_turn_conflict');
    const [r,c,x,y]=move;
    if(room.board[r][c]?.[0]!==room.turn||!legal(room.board,r,c).some(([row,col])=>row===x&&col===y))
      fail(400,'chess_illegal_move');
    const changed=await one(db,`UPDATE chess_rooms SET board=$2,turn=$3,version=version+1,last_move=$4
      WHERE id=$1 RETURNING *`,[room.id,JSON.stringify(apply(room.board,...move)),opp(room.turn),JSON.stringify(move)]);
    return state(changed,req.profile);
  }));
}
