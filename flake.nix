{
  description = "Portail de consultation des devoirs";
  inputs.environnement.url = "github:mpi-informatique/tp-environnement";
  outputs = { self, environnement }: {
    devShells = environnement.inputs.nixpkgs.lib.genAttrs environnement.lib.systems (system:
      let pkgs = environnement.legacyPackages.${system}.pkgs; in {
        default = pkgs.mkShellNoCC { packages = [ pkgs.nodejs_22 ]; };
      });
  };
}
