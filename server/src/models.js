import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  name:{type:String,required:true,trim:true,maxlength:60},
  email:{type:String,required:true,unique:true,lowercase:true,trim:true},
  passwordHash:{type:String,required:true},
  role:{type:String,enum:['fan','admin'],default:'fan'}
},{timestamps:true});

const matchSchema = new mongoose.Schema({
  _id:{type:String,default:'demo'},
  title:{type:String,default:'India vs Australia'},
  status:{type:String,default:'live'},
  teams:{type:[String],default:['India','Australia']},
  innings:{type:Number,default:1},
  battingTeam:{type:String,default:'India'},
  bowlingTeam:{type:String,default:'Australia'},
  createdAt:{type:Date,default:Date.now}
},{_id:false});

const ballSchema = new mongoose.Schema({
  matchId:{type:String,index:true,required:true},
  seq:{type:Number,required:true},
  innings:{type:Number,default:1},
  over:{type:Number,required:true},
  ball:{type:Number,required:true},
  batter:{type:String,required:true},
  bowler:{type:String,required:true},
  runs:{type:Number,default:0},
  extras:{type:Number,default:0},
  extraType:{type:String,default:null},
  total:{type:Number,required:true},
  wicket:{type:Boolean,default:false},
  wicketType:{type:String,default:null},
  legal:{type:Boolean,default:true},
  commentary:{type:String,default:''},
  createdAt:{type:Date,default:Date.now}
},{versionKey:false});
ballSchema.index({matchId:1,seq:1},{unique:true});
ballSchema.index({matchId:1,innings:1,over:1,seq:1});

const predictionSchema = new mongoose.Schema({
  matchId:{type:String,required:true,index:true},
  userId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  innings:{type:Number,required:true},
  over:{type:Number,required:true},
  bucket:{type:String,enum:['0-5','6-10','11+'],required:true},
  points:{type:Number,default:0},
  scored:{type:Boolean,default:false}
},{timestamps:true});
predictionSchema.index({matchId:1,userId:1,innings:1,over:1},{unique:true});

const chatSchema = new mongoose.Schema({
  matchId:{type:String,required:true,index:true},
  userId:{type:mongoose.Schema.Types.ObjectId,ref:'User',required:true},
  name:{type:String,required:true},
  text:{type:String,required:true,maxlength:400},
  createdAt:{type:Date,default:Date.now}
});

export const User=mongoose.model('User',userSchema);
export const Match=mongoose.model('Match',matchSchema);
export const Ball=mongoose.model('Ball',ballSchema);
export const Prediction=mongoose.model('Prediction',predictionSchema);
export const Chat=mongoose.model('Chat',chatSchema);
