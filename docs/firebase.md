# Firebase no PatioGo

O PatioGo usa o mesmo formulário de usuário e senha para o administrador e as empresas. O usuário `gabriel` é o único administrador da plataforma. Ele seleciona a empresa que deseja monitorar. Cada conta de empresa abre diretamente a empresa à qual está vinculada.

Os registros de login ficam em `platformUsers/{usuario}`, com perfil, vínculo quando aplicável, salt e hash scrypt da senha. Somente o servidor acessa esses registros. Após a validação, o servidor emite um token personalizado. As regras do Firestore verificam o perfil e a empresa antes de autorizar cada acesso. O documento `platform/admin` vincula o único UID administrativo e sua versão de sessão. O recadastro da senha invalida o acesso das sessões administrativas anteriores.

## Configurar o primeiro acesso

Se o projeto ainda não tiver inicializado o Firebase Authentication, abra **Firebase Console → Authentication → Vamos começar** uma vez. O PatioGo usa usuário e senha do Firestore com tokens personalizados. Deixe os provedores de login por e-mail e Google desativados.

1. Dê ao servidor credenciais administrativas do mesmo projeto indicado em `config.js`. Use `GOOGLE_APPLICATION_CREDENTIALS` apontando para a chave da conta de serviço ou configure `PATIOGO_FIREBASE_CLIENT_EMAIL` e `PATIOGO_FIREBASE_PRIVATE_KEY`. Em desenvolvimento, as variáveis podem ficar no `.env.local`, ignorado pelo Git. Para usar o arquivo JSON, adicione `GOOGLE_APPLICATION_CREDENTIALS="/caminho/absoluto/da-chave.json"` nesse arquivo e reinicie o Vite. A configuração Web de `config.js` é usada pelo navegador.
2. Publique [firestore.rules](../firestore.rules) com a Firebase CLI. Com a conta de serviço autorizada para publicar regras e `GOOGLE_APPLICATION_CREDENTIALS` configurada, use `firebase deploy --only firestore:rules --project ID_DO_PROJETO`. Substitua o ID pelo `projectId` de `config.js`. O fluxo usa tokens personalizados e dispensa configurar um provedor de login por e-mail no Console.
3. Na raiz do projeto, cadastre a senha do usuário `gabriel`. No zsh, o comando abaixo solicita a senha sem exibi-la.

   ```zsh
   read -rs 'patiogo_password?Senha do administrador: '
   printf '%s\n' "$patiogo_password" | npm run admin:set
   unset patiogo_password
   ```

4. Execute `npm run dev` e entre com `gabriel` e a senha cadastrada. Use **Cadastrar empresa** para criar o primeiro registro. Volte à lista de empresas e escolha **Criar acesso** na empresa desejada. Defina o usuário e a senha que ela usará para entrar.

Os endpoints `POST /api/auth/login` e `POST /api/auth/company-user` funcionam no Vite para desenvolvimento e como funções Node na Vercel. Uma hospedagem que serve apenas o conteúdo de `dist/` precisa disponibilizar esses endpoints no mesmo domínio. Para expirar registros de tentativas de login, o Firestore pode usar TTL no campo `expireAt` da coleção `platformLoginLimits`.

O catálogo de empresas e os dados cadastrais exibidos na OS vêm do Firestore. Os registros operacionais ficam em `businesses/{cnpj}/records`. Para trazer cadastros antigos, abra a empresa no navegador e endereço originais e selecione **Importar cadastros**. O sistema preserva registros existentes com o mesmo ID.
