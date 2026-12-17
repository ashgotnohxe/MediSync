// Transform import.meta.env -> process.env when running under Jest
function transformImportMetaEnv({ types: t }) {
  return {
    visitor: {
      MemberExpression(path) {
        if (
          t.isMetaProperty(path.node.object) &&
          t.isIdentifier(path.node.property, { name: "env" })
        ) {
          path.replaceWith(
            t.memberExpression(
              t.identifier("process"),
              t.identifier("env")
            )
          );
        }
      },
    },
  };
}

module.exports = {
  presets: [
    ["@babel/preset-env", { targets: { node: "current" } }],
    ["@babel/preset-react", { runtime: "automatic" }],
  ],
  plugins: [transformImportMetaEnv],
};
