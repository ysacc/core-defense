import { randomBytes } from 'node:crypto';
import { one, rows, transaction } from './db.mjs';
import { classicInitial, classicMove } from './classic-chess.mjs';
import { gridGames, gridBoard, gridMove, gridResult } from '../multiplayer/grid-rules.mjs';
import { apply, initialBoard, legal, opp } from '../chess-pro/rules.mjs';

export function installChessRooms({pool,route,authenticate,object,fail}) {
  const invite={type:'string',pattern:'^[A-Za-z0-9_-]{12}$'};
  route('GET','/api/multiplayer/invites/:code',null,{code:invite},null,async req=>{
    const match=await one(pool,`SELECT game_slug FROM chess_rooms
      WHERE invite_code=$1 AND NOT is_public AND expires_at>now()`,[req.params.code]);
    if(!match)fail(404,'chess_room_not_found');
    return {game:match.game_slug};
  });

  for(const game of ['chess-pro','ajedrez-clasico','zombie-siege',...Object.keys(gridGames)])
    installGame(game);
  function installGame(game) {
    const params={id:{type:'string',pattern:'^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$'}};
    const classic=game==='ajedrez-clasico';
    const grid=gridGames[game];
    const siege=game==='zombie-siege';
    const path=game==='chess-pro'?'/api/chess/rooms':'/api/multiplayer/'+game+'/rooms';
    const table='SELECT * FROM chess_rooms WHERE id=$1 AND game_slug=$2 AND expires_at>now()';
    const state=(room,profile)=>({
      id:room.id,game:room.game_slug,public:room.is_public,invite:room.invite_code,side:room.white===profile?'w':'b',ready:Boolean(room.black),
      board:classic?room.board.board:room.board,
      ...(classic?{moves:room.board.moves,result:room.board.result}:grid?{result:gridResult(room.board,grid)}:{}),
      ...(siege?{
        board:room.board.snapshot, updatedAt:room.board.updatedAt,
        commands:room.white===profile?room.board.commands:[],
      }:{}),
      turn:room.turn,version:room.version,lastMove:room.last_move,
    });
    function participant(room,profile) {
      if(!room||(room.white!==profile&&room.black!==profile))fail(404,'chess_room_not_found');
    }
    route('GET',path,null,null,null,()=>rows(pool,`SELECT r.id, p.display_name AS host
      FROM chess_rooms r JOIN profiles p ON p.id=r.white
      WHERE r.game_slug=$1 AND r.is_public AND r.black IS NULL AND r.expires_at>now()
      ORDER BY r.expires_at DESC LIMIT 30`,[game]));

    const create = (req,isPublic) => transaction(pool,async db=>{
      await db.query('SELECT id FROM profiles WHERE id=$1 FOR UPDATE',[req.profile]);
      if((await one(db,'SELECT count(*)::int AS total FROM chess_rooms WHERE white=$1 AND expires_at>now()',[req.profile])).total>=3)
        fail(429,'chess_room_limit');
      const code=isPublic?null:randomBytes(9).toString('base64url');
      const room=await one(db,`INSERT INTO chess_rooms(white,board,game_slug,is_public,invite_code,expires_at)
        VALUES ($1,$2,$3,$4,$5,now()+CASE WHEN $4 THEN interval '10 minutes' ELSE interval '24 hours' END) RETURNING *`,[
        req.profile,JSON.stringify(classic?classicInitial():grid?gridBoard(grid):siege?{snapshot:[],commands:[],updatedAt:0}:initialBoard()),game,isPublic,code,
      ]);
      return state(room,req.profile);
    });
    route('POST',path,authenticate,null,null,req=>create(req,false));
    route('POST',path+'/public',authenticate,null,null,req=>create(req,true));

    route('GET',path+'/:id',authenticate,params,null,async req=>{
      const room=await one(pool,table,[req.params.id,game]);
      participant(room,req.profile);
      return state(room,req.profile);
    });
    const join = (req,byCode) => transaction(pool,async db=>{
      const statement=byCode
        ? 'SELECT * FROM chess_rooms WHERE invite_code=$1 AND game_slug=$2 AND NOT is_public AND expires_at>now()'
        : table;
      let room=await one(db,statement+' FOR UPDATE',[byCode?req.params.code:req.params.id,game]);
      if(!room)fail(404,'chess_room_not_found');
      if(room.white===req.profile||room.black===req.profile)return state(room,req.profile);
      // New private rooms use their invitation code. Older UUID invitations still work.
      if(!byCode&&room.invite_code)fail(404,'chess_room_not_found');
      if(room.black)fail(409,'chess_room_full');
      room=await one(db,"UPDATE chess_rooms SET black=$2,expires_at=now()+interval '24 hours' WHERE id=$1 RETURNING *",[room.id,req.profile]);
      return state(room,req.profile);
    });
    route('POST',path+'/:id/join',authenticate,params,null,req=>join(req,false));
    route('POST',path+'/invite/:code',authenticate,{code:invite},null,req=>join(req,true));

    if (siege) {
      const integer = (minimum, maximum) => ({type:'integer', minimum, maximum});
      const number = (minimum, maximum) => ({type:'number', minimum, maximum});
      const array = (items, maxItems) => ({type:'array', items, maxItems});
      const snapshot = object({
        wave:integer(1,10000), phase:{type:'string',enum:['prep','fight','end']}, paused:{type:'boolean'},
        players:{...array(object({
          hp:number(-100,100), coins:number(0,1e7), score:integer(0,1e7), alive:{type:'boolean'},
          towers:array(object({slot:integer(0,53),type:integer(0,10)}),18),
          enemies:array(object({id:integer(1,1e9),x:number(-8,8),kind:integer(0,3)}),500),
        }),3), minItems:3},
      });
      const edit = (handler) => async req => transaction(pool, async db => {
        const room = await one(db,table+' FOR UPDATE',[req.params.id,game]);
        participant(room,req.profile);
        if (!room.black) fail(409,'siege_waiting_for_player');
        const board = handler(req,room);
        const changed = await one(db,`UPDATE chess_rooms SET board=$2,version=version+1
          WHERE id=$1 RETURNING *`,[room.id,JSON.stringify(board)]);
        return state(changed,req.profile);
      });
      route('PUT',path+'/:id/snapshot',authenticate,params,object({
        snapshot, acknowledged:array({type:'string',pattern:'^[a-f0-9]{24}$'},12),
      }),edit((req,room)=>{
        if (room.white!==req.profile) fail(403,'siege_host_required');
        const now = Date.now();
        if (now-room.board.updatedAt<450) fail(429,'siege_sync_rate');
        const {snapshot:next,acknowledged} = req.body;
        if (next.players.some((p,lane)=>p.towers.some(t=>Math.floor(t.slot/18)!==lane)))
          fail(400,'siege_invalid_lane');
        return {snapshot:[next],updatedAt:now,commands:room.board.commands.filter(c=>!acknowledged.includes(c.id))};
      }));
      route('POST',path+'/:id/command',authenticate,params,object({
        action:{type:'string',enum:['build','send']}, slot:integer(0,2*18-1), type:integer(0,10),
      }),edit((req,room)=>{
        if (room.black!==req.profile) fail(403,'siege_guest_required');
        const [current] = room.board.snapshot;
        const {action,slot} = req.body;
        if (!current || !current.players[1].alive || current.phase==='end'||current.paused||
            (action==='build' ? slot<18 : current.phase!=='fight'||current.wave<3||![0,2].includes(slot)))
          fail(409,'siege_action_unavailable');
        if (room.board.commands.length>=12) fail(429,'siege_command_limit');
        return {...room.board,commands:[...room.board.commands,{...req.body,id:randomBytes(12).toString('hex')}]};
      }));
      return;
    }

    route('PUT',path+'/:id/move',authenticate,params,object({
      version:{type:'integer',minimum:0,maximum:10000},
      move:{type:'array',minItems:grid?2:4,maxItems:grid?2:classic?5:4,items:{type:'integer',minimum:0,maximum:grid?Math.max(grid.rows,grid.columns)-1:7}},
    }),req=>transaction(pool,async db=>{
      const room=await one(db,table+' FOR UPDATE',[req.params.id,game]);
      participant(room,req.profile);
      const {move,version}=req.body;
      if(!room.black||version!==room.version||room.turn!==state(room,req.profile).side||room.version>=10000)
        fail(409,'chess_turn_conflict');
      let next;
      let lastMove=move;
      if(classic && (move.length===4 || move[4]<=3))next=classicMove(room.board,move);
      else if(grid){
        const applied=gridMove(room.board,grid,room.turn,move);
        next=applied?.board;
        if(applied)lastMove=applied.lastMove;
      }else if(!classic){
        const [r,c,x,y]=move;
        if(room.board[r][c]?.[0]===room.turn&&legal(room.board,r,c).some(([row,col])=>row===x&&col===y))
          next=apply(room.board,...move);
      }
      if(!next)fail(400,'chess_illegal_move');
      const changed=await one(db,`UPDATE chess_rooms SET board=$2,turn=$3,version=version+1,last_move=$4
        WHERE id=$1 RETURNING *`,[room.id,JSON.stringify(next),opp(room.turn),JSON.stringify(lastMove)]);
      return state(changed,req.profile);
    }));
  }
}
