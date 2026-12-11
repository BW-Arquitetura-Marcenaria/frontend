export type RegraSenhaItem = {
  label: string;
  ok: boolean;
};

export function avaliarRegrasSenha(senha: string): RegraSenhaItem[] {
  return [
    { label: "Mín. 8 caracteres", ok: senha.length >= 8 && senha.length <= 72 },
    { label: "Letra maiúscula", ok: /[A-ZÀ-Ý]/.test(senha) },
    { label: "Número", ok: /\d/.test(senha) },
    { label: "Caractere especial", ok: /[^A-Za-zÀ-ÿ0-9\s]/.test(senha) },
  ];
}

export function validarSenhaForte(senha: string, rotulo = "A senha"): string | null {
  if (senha.length < 8 || senha.length > 72) {
    return `${rotulo} deve ter entre 8 e 72 caracteres, incluindo letra maiúscula, número e caractere especial.`;
  }
  const regras = avaliarRegrasSenha(senha);
  if (regras.some((r) => !r.ok)) {
    return `${rotulo} deve incluir ao menos uma letra maiúscula, um número e um caractere especial.`;
  }
  return null;
}
