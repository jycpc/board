# Rating Board

基于 Vue 和 Vite 的静态排行榜。

## 配置 Secret

在仓库的 `Settings → Environments → github-pages → Environment secrets` 中添加名为 `BOARD_JSON` 且符合以下结构的 JSON Secret：

```ts
type Player = {
  cf?: string;         // Codeforces 用户名，无账号则省略
  at?: string;         // AtCoder 用户名，无账号则省略
  captain?: true;      // 仅队长标记，其余省略
};

type Team = {
  name: string;                    // 队伍名称
  members: Record<string, Player>; // 键 = 成员姓名
};

type Data = Record<string /* 年级，如 "2025" */, Team[]>;
```

## 部署 Pages

每天北京时间 04:00、16:00 或 `main` 分支收到 push 时更新并部署，也可在 Actions 页面手动运行 Update and deploy。GitHub Actions 从环境 Secret 读取队伍配置，获取 Codeforces 和 AtCoder rating，生成数据并部署网站。

首次部署需将 `Settings → Pages → Build and deployment → Source` 设为 GitHub Actions。

## 许可

[MIT](LICENSE)
