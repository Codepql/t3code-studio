import { studioText } from '../overlay.mjs';
// Pure helpers shared by the injected renderer and the offline package reader.
export function createWorkspaceTools() {
  const titles=[studioText('构建新功能', 'Build a feature'),studioText('审查代码', 'Review code'),studioText('修复问题', 'Fix a bug'),studioText('激发灵感', 'Brainstorm')];
  const subtitles=[studioText('拆解需求与实现步骤', 'Plan implementation'),studioText('定位风险与改进建议', 'Find risks'),studioText('追踪根因并快速修复', 'Trace and repair'),studioText('发散方向与方案对比', 'Compare ideas')];
  const prompts=[
    studioText('请先拆解以下需求，列出实现步骤和验证方式，再开始开发：', 'Plan and verify the following feature before implementing it:'),
    studioText('请审查以下代码，按严重程度列出风险和改进建议：', 'Review this code and rank risks by severity:'),
    studioText('请给出复现步骤、定位根因并修复这个问题：', 'Reproduce, diagnose and fix this issue:'),
    studioText('请提出三个不同的创意方向，说明各自的亮点和适用场景：', 'Suggest three ideas with strengths and use cases:'),
  ];
  const icons=['构建','审查','修复','灵感','终端','文档'];
  const defaults=titles.map((title,icon)=>({title,icon,prompt:prompts[icon],subtitle:subtitles[icon],hidden:false}));
  function cards(config) {
    return config.shortcuts ?? defaults.map((item,i)=>({...item,title:config.cards?.[i]||item.title}));
  }
  function variables(config, project, now=new Date()) {
    const h=now.getHours();
    const values={
      用户名:config.nickname?.trim()||'朋友', 当前时间:now.toTimeString().slice(0,5),
      日期:now.toLocaleDateString('zh-CN'), 星期:'星期'+'日一二三四五六'[now.getDay()],
      项目名称:project?.trim()||studioText('当前项目', 'Current project'), 时间问候:h<6?studioText('夜深了', 'Working late'):h<12?studioText('早上好', 'Good morning'):h<18?studioText('下午好', 'Good afternoon'):studioText('晚上好', 'Good evening'),
    };
    return text=>String(text??'').replace(/\{([^{}]+)\}/g,(token,key)=>Object.hasOwn(values,key)?values[key]:token);
  }
  function portable(config) {
    const {copies,nickname,enabled,cards:legacy,...rest}=config;
    return {...rest,shortcuts:cards(config)};
  }
  function validate(pkg,normalize) {
    const fail=()=>{throw Error('主题包含有不支持的字段、路径或内容');};
    if (pkg?.format!=='t3-dream-space'||pkg.version!==1||Object.keys(pkg).length!==3||
        !pkg.workspace||typeof pkg.workspace!=='object') fail();
    const config=normalize({workspace:pkg.workspace}).workspace;
    if (!config) fail();
    const safe=portable(config);
    // Compare to the schema-normalized object. Never assign raw import keys to DOM or state.
    function compare(raw,expected,depth) {
      if (depth>5) fail();
      if (expected && typeof expected==='object') {
        if (!raw||typeof raw!=='object'||Array.isArray(raw)!==Array.isArray(expected)||
            Object.keys(raw).length!==Object.keys(expected).length) fail();
        for (const key of Object.keys(expected)) {
          if (!Object.hasOwn(raw,key)) fail();
          compare(raw[key],expected[key],depth+1);
        }
      } else if (raw!==expected) fail();
    }
    compare(pkg.workspace,safe,0);
    for(const s of [safe.title,safe.subtitle,safe.signature,safe.placeholder,
      ...safe.shortcuts.flatMap(c=>[c.title,c.subtitle,c.prompt])]) {
      if (/(?:[a-z]:[\\/]|\\\\|(?:^|[\s"'=：(（])\/|\.{2}[\\/]|(?:https?|file|data|javascript|vbscript|blob):|<\s*\/?\s*[a-z]|[\u0000-\u0008])/i.test(s)) fail();
    }
    return config;
  }
  function pack(draft,include,normalize) {
    const config=normalize({workspace:{...draft,copies:[],bg:include.bg?draft.bg:'',hero:include.hero?draft.hero:''}}).workspace;
    const pkg={format:'t3-dream-space',version:1,workspace:portable(config)};
    validate(pkg,normalize);
    return pkg;
  }
  async function unpack(file,normalize,dimensions) {
    if(!file || file.size>512*1024 || !/\.json$/i.test(file.name)) throw Error('请选择小于 512 KB 的 JSON 主题包');
    const config=validate(JSON.parse(await file.text()),normalize);
    for(const url of [config.bg,config.hero]) {
      if(!url)continue;
      const bytes=Uint8Array.from(atob(url.split(',')[1]),c=>c.charCodeAt(0));
      if (String.fromCharCode(...bytes.slice(0,4))!=='RIFF' ||
          new DataView(bytes.buffer).getUint32(4,true)!==bytes.length-8) throw Error('无效 WebP');
      const [w,h]=dimensions(bytes.buffer);
      if(!w||!h||Math.max(w,h)>1440) throw Error('图片尺寸不符合限制');
      const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/webp'}));
      bitmap.close();
    }
    return config;
  }
  return {cards,variables,icons,pack,unpack};
}
