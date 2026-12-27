import {writeFileSync,copyFileSync} from "node:fs";

const month = Number(new Intl.DateTimeFormat("en", {
  timeZone:"America/Toronto", month:"numeric"
}).format(new Date()));
const season = ["Winter","Spring","Summer","Autumn"][Math.floor((month % 12)/3)];
copyFileSync("assets/"+season+".png","assets/banner.png");

const response = await fetch("https://api.github.com/graphql", {
  method:"POST",
  headers:{ Authorization:"Bearer "+process.env.GH_TOKEN, "Content-Type":"application/json" },
  body: JSON.stringify({
    query: "query($user:String!) { user(login:$user) { contributionsCollection { contributionCalendar { weeks { contributionDays { weekday contributionLevel } } } } } }",
    variables: { user:process.env.GITHUB_REPOSITORY_OWNER }
  })
});
if(!response.ok) throw Error("Calendar request failed: "+response.status);
const {data}=await response.json();
const weeks=data.user.contributionsCollection.contributionCalendar.weeks;
if(!weeks.length) throw Error("Missing contribution weeks");
writeFileSync("assets/snake.svg", drawSnake(weeks));

function drawSnake(weeks) {
  const colors={NONE:"#8997a52a",FIRST_QUARTILE:"#85ccbd",SECOND_QUARTILE:"#40ad9c",THIRD_QUARTILE:"#188c84",FOURTH_QUARTILE:"#12665f"};
  const grid=[], trail=[];
  const count=weeks.length*7;
  const total=count+58;
  const percent=i=>(100*i/total).toFixed(3)+"%";
  // Each column represents one week. Reverse alternate columns to keep the path continuous.
  weeks.forEach((week,x)=>{
    for(let step=0;step<7;step++){
      const y=x%2 ? 6-step : step;
      const level=week.contributionDays.find(d=>d.weekday===y)?.contributionLevel;
      const i=trail.length;
      trail.push(percent(i)+"{transform:translate("+x*14+"px,"+y*14+"px)}");
      grid.push('<rect x="'+x*14+'" y="'+y*14+'" fill="'+colors.NONE+'"/>');
      if(level && level!=="NONE"){
        grid.push('<rect class="food" x="'+x*14+'" y="'+y*14+'" fill="'+colors[level]+'" style="animation-delay:'+((i+1)*.07).toFixed(2)+'s"/>');
      }
    }
  });
  const body=Array.from({length:8},(_,i)=>'<rect class="segment" fill="'+(i===7?'#ff976b':'#548cbf')+'" opacity="'+(.42+i*.08).toFixed(2)+'" style="animation-delay:'+((7-i)*.07).toFixed(2)+'s"/>');
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 -1 '+weeks.length*14+' 99"><title>Weekly contribution calendar</title><style>'+
    'rect{width:11px;height:11px;rx:3px}.segment{visibility:hidden}'+
    '@media(prefers-reduced-motion:no-preference){.segment{animation:move '+total*.07+'s linear infinite}.food{animation:eat '+total*.07+'s steps(1) infinite}}'+
    '@keyframes move{0%{visibility:visible}'+trail.join('')+percent(count-1)+'{visibility:hidden}100%{visibility:hidden}}'+
    '@keyframes eat{0%{opacity:0}'+percent(count+15)+'{opacity:1}100%{opacity:1}}</style>'+grid.join('')+body.join('')+'</svg>';
}
