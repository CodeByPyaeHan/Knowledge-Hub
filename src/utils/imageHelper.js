export const formatImageModules = (modules) => {
  return Object.fromEntries(
    Object.entries(modules).map(([path, module]) => [
      path.split("/").pop(),
      module.default,
    ]),
  );
};
