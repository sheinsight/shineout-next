const path = require('path');
const packages = ['hooks', 'base', 'shineout-style', 'theme', 'shineout'];
const fs = require('fs');
const { execFile } = require('child_process');
const { promisify } = require('util');

const execFileAsync = promisify(execFile);
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// 写入 Sigstore 透明日志（--provenance）偶发 500，重试即可恢复
const PUBLISH_RETRY_TIMES = 3;
const PUBLISH_RETRY_DELAY = 10000;

const mianPackage = require(path.resolve(__dirname, '../package.json'));
const version = mianPackage.version;

// 获取version中的 tag 比如 3.0.0-alpha.1 中的 alpha
let tag = (version.split('-')[1] || '').split('.')[0] || 'latest';
if (tag === 'rc') {
  tag = 'next-3';
}
const mainVersion = version.split('.')[0];
if (mainVersion !== '3') {
  console.error('version 不是 3.x.x');
  process.exit(1);
}

console.log('version', version);
console.log('tag', tag);

const buildJason = (name) => {
  const packagePath = path.resolve(__dirname, `../packages/${name}/package.json`);
  const pkg = require(packagePath);
  pkg.version = version;
  pkg.repository = mianPackage.repository
  pkg.authors = mianPackage.authors;
  pkg.license = mianPackage.license;
  delete pkg.scripts;
  delete pkg.devDependencies;
  ['main', 'module', 'typings'].forEach((item) => {
    if (pkg[item]) {
      pkg[item] = pkg[item].replace(/^\.\/dist\//, './');
    }
  });
  if (pkg.dependencies) {
    Object.keys(pkg.dependencies).forEach((item) => {
      if (pkg.dependencies[item].startsWith('workspace')) {
        pkg.dependencies[item] = version;
      }
    });
  }
  fs.writeFileSync(
    path.resolve(__dirname, `../packages/${name}/dist/package.json`),
    JSON.stringify(pkg, null, 2),
  );
};

const copyFile = (name) => {
  const targetPath = path.resolve(__dirname, `../packages/${name}/dist`);
  const sourcePath = path.resolve(__dirname, `../`);
  // 从sourcePath复制到targetPath 复制 LICENSE
  fs.copyFileSync(`${sourcePath}/LICENSE`, `${targetPath}/LICENSE`);
  if (name === 'shineout') {
    // 从sourcePath复制到targetPath 复制 README.md
    fs.copyFileSync(`${sourcePath}/README.md`, `${targetPath}/README.md`);
    fs.copyFileSync(`${sourcePath}/README-zh_CN.md`, `${targetPath}/README-zh_CN.md`);
  }
};

const validateFile = (name) => {
  const distPath = path.resolve(__dirname, `../packages/${name}/dist`);
  if (!fs.existsSync(distPath)) {
    console.error(`${distPath} 不存在`);
    process.exit(1);
  }
  const esPath = path.resolve(__dirname, `../packages/${name}/dist/esm`);
  const cjsPath = path.resolve(__dirname, `../packages/${name}/dist/cjs`);
  if (!fs.existsSync(esPath) || !fs.existsSync(cjsPath)) {
    console.error(`${esPath} 或 ${cjsPath} 不存在`);
    process.exit(1);
  }
  const umdPath = path.resolve(__dirname, `../packages/${name}/dist/dist`);
  if (name === 'shineout' && !fs.existsSync(umdPath)) {
    console.error(`${umdPath} 不存在`);
    process.exit(1);
  }
};

const errorText = (error) => `${error.stderr || ''}${error.stdout || ''}${error.message || ''}`;

// npm 对已发布过的版本返回 E403 "You cannot publish over the previously published versions"
const isAlreadyPublished = (error) =>
  /cannot publish over the previously published versions/i.test(errorText(error));

const isTlogError = (error) => /TLOG_CREATE_ENTRY_ERROR/.test(errorText(error));

const publishPackage = async (name) => {
  const distPath = path.resolve(__dirname, `../packages/${name}/dist`);
  const packageName = require(path.resolve(__dirname, `../packages/${name}/package.json`)).name;
  const args = ['publish', distPath, '--access', 'public', '--provenance'];
  if (tag) args.push('--tag', tag);

  for (let attempt = 1; attempt <= PUBLISH_RETRY_TIMES; attempt++) {
    try {
      const { stdout } = await execFileAsync('npm', args, { maxBuffer: 20 * 1024 * 1024 });
      console.log(stdout);
      return;
    } catch (error) {
      // 重跑流程时，之前已发布成功的包不能重复发布，直接跳过
      if (isAlreadyPublished(error)) {
        console.log(`${packageName}@${version} 已发布，跳过`);
        return;
      }
      // 只重试透明日志的偶发错误，其他错误（权限、网络配置等）重试没有意义，直接失败
      if (!isTlogError(error) || attempt === PUBLISH_RETRY_TIMES) throw error;
      console.error(`${packageName}@${version} 写入透明日志失败，${PUBLISH_RETRY_DELAY / 1000}s 后重试（${attempt}/${PUBLISH_RETRY_TIMES}）`);
      await sleep(PUBLISH_RETRY_DELAY);
    }
  }
};

// 按顺序逐个发布（shineout 依赖前面的包），任何一个失败立即停止，避免并发导致只发布出一部分
const main = async () => {
  for (const name of packages) {
    validateFile(name);
    buildJason(name);
    copyFile(name);
    await publishPackage(name);
  }
};

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
