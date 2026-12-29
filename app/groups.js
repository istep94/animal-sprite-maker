// The order of animations on the page: by meaning, not as in the file. What is not on the lists is an action.
const OF = {
  move: 'Walk Trot Wade Canter Gallop Run Sprint Lope Hop Stot Bound Dash Sneak Track ThreatWalk Strut WalkBack TurnLeft TurnRight Jump JumpRun Slither SlitherFast Sidewind Swim TakeOff Glide Fly Soar SoarBank Land Climb ClimbIdle ClimbDown Carry Hover BankLeft BankRight Swoop Creep BackAway Forage',
  fight: 'Charge Gore Lunge Bite Tear Pounce Spar Swipe Strike Slam Stomp Kick Buck Headbutt HornAttack Peck Sting Pinch Spur HitFront HitLeft HitRight Hit Scared Faint FlyHit Death DeathRun DeathFly Flurry Latch Release',
  voice: 'Bugle Howl HowlSit Scream Growl Gekker Bark PlayBow Frolic Submit Play Happy Roar Bellow Neigh Bray Meow Hiss Moo Bleat Oink Squeal Honk Cluck Crow Call Rattle Threat ThreatIn ThreatUp ThreatDown ThreatOut Rear Stamp PawGround HeadShake Balk Hump Chitter Hoot Screech Clack Puff Slim Yip Alarm Warn Thump',
  calm: 'Idle LookAround LookBack Alert AlertIn AlertIdle AlertOut HeadSpin HeadBob Listen LookUp Stand StandIdle Sniff SniffDown SniffUp SniffAir Shake Scratch Stretch Dig DigStart DigEnd Cache EatIn Eat EatOut GrazeIn Graze GrazeOut Browse Dive Chew Drink SitDown SitIdle SitUp LieDown Rest SleepIn Sleep SleepOut GetUp Feel Wash Handle Rummage StandUp StandDown Groom Lick Rub Knead BellyUp Preen DustBath Wallow RootIn Root RootOut BaskDown Bask BaskUp SpreadIn Spread SpreadOut SunIn Sun SunOut Tongue Milk LayEgg Scrape Dabble Nuzzle Roll Pellet Coil CoilIdle Uncoil Curl CurlIdle Uncurl HunkerDown Hunker HunkerUp ScratchEar CheekRub',
};
const where = new Map(Object.entries(OF).flatMap(([group, names]) => names.split(' ').map((n, i) => [n, { group, i }])));
/** Names from someone else's model, walking or Sword Attack 2: by the words inside. */
const GUESS = { fight: /attack|punch|kick|slash|hit|death|dying|dead|die|shoot|fire|block|fight|combat|react/i, move: /walk|(?<!d)run|jog|trot|gallop|sprint|sneak|crawl|jump|swim|fly|climb|turn|strafe|roll|dodge|land/i, voice: /laugh|cry|cheer|angry|happy|wave|talk|yell|dance|clap/i, calm: /idle|sit|sleep|lie|lying|rest|stand|breath|still/i };
const guess = (name) => Object.keys(GUESS).find((g) => GUESS[g].test(name)) ?? 'action';
const group = (c) => (c.layer ? 'layer' : where.get(c.name)?.group ?? (c.own ? guess(c.name) : 'action')), rank = (c) => where.get(c.name)?.i ?? 999;

/** [[group, animations], …] without empty groups. */
export const grouped = (clips) => ['move', 'fight', 'action', 'voice', 'calm', 'layer'].map((g) => [g, clips.filter((c) => group(c) === g).sort((a, b) => rank(a) - rank(b))]).filter(([, list]) => list.length);
/** The name of an animation in words: WalkBack is Walk back. */
export const spaced = (name) => name.replace(/(?<=[a-z])[A-Z]/g, (c) => ` ${c.toLowerCase()}`);
