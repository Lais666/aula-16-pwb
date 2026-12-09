/* Código completo da API (aulas 09-12) */
var C1 = [
    ["from flask import Flask, jsonify, request\nimport fdb\n\napp = Flask(__name__)\n\n", "Imports", "Sai o <code>render_template</code>, entra o <b>jsonify</b>: ele transforma dados do Python em <b>JSON</b>. O <code>request</code> lê o JSON que chega."],
    ["# Configurações da conexão\nhost = 'localhost'\ndatabase = r'C:\\banco\\livro.FDB'\nuser = 'sysdba'\npassword = 'sysdba'\n\n", "Dados do banco", "Os mesmos das aulas anteriores: o mesmo banco da biblioteca."],
    ["con = fdb.connect(host=host, database=database, user=user, password=password)\n\n", "Conectar", "Abre a conexão com o Firebird. A tabela LIVROS continua a mesma: ID_LIVRO, TITULO, AUTOR, ANO_PUBLICACAO."],
    ["if __name__ == '__main__':\n    app.run(debug=True)\n", "Ligar", "Pronto! Agora vamos colocar as rotas da API <b>antes</b> do <code>app.run</code>."]
  ];
var C2 = [
    ["@app.route('/livro', methods=['GET'])\ndef livro():\n    cur = con.cursor()\n", "A rota GET", "<b>GET /livro</b>: quem chamar recebe a lista de livros."],
    ["    cur.execute(\"SELECT id_livro, titulo, autor, ano_publicacao FROM livros\")\n    livros = cur.fetchall()\n\n", "SELECT", "O mesmo SELECT da aula 5. <code>fetchall()</code> traz uma lista de <b>tuplas</b>."],
    ["    livros_dic = []\n    for livro in livros:\n        livros_dic.append({\n            'id_livro': livro[0],\n            'titulo': livro[1],\n            'autor': livro[2],\n            'ano_publicacao': livro[3]\n        })\n\n", "Tupla → dicionário", "Cada tupla vira um <b>dicionário</b> com nome em cada campo. Assim o JSON fica legível: <code>\"titulo\": \"Divergente\"</code>."],
    ["    return jsonify(mensagem='Lista de Livros', livros=livros_dic)\n\n", "jsonify", "Devolve o JSON: <code>{\"mensagem\": \"Lista de Livros\", \"livros\": [...]}</code>. 🎉"]
  ];
var C3 = [
    ["@app.route('/livros', methods=['POST'])\ndef criar_livro():\n", "A rota POST", "A <b>mesma URL</b> /livros, mas com POST: cadastrar."],
    ["    data = request.get_json()\n    titulo = data.get('titulo')\n    autor = data.get('autor')\n    ano_publicacao = data.get('ano_publicacao')\n\n", "Ler o JSON", "No site era <code>request.form</code>. Na API, os dados chegam em JSON: <code>request.get_json()</code>."],
    ["    cursor = con.cursor()\n    cursor.execute(\"SELECT 1 FROM livros WHERE TITULO = ?\", (titulo,))\n    if cursor.fetchone():\n        return jsonify({\"error\": \"Livro já cadastrado\"}), 400\n\n", "Já existe?", "Igual à aula 6, mas no lugar do flash devolvemos JSON com o código <b>400</b> (erro de quem pediu)."],
    ["    cursor.execute(\"INSERT INTO livros (TITULO, AUTOR, ANO_PUBLICACAO) \"\n                   \"VALUES (?, ?, ?)\", (titulo, autor, ano_publicacao))\n    con.commit()\n    cursor.close()\n\n", "INSERT + commit", "Grava no banco. Sem <code>commit()</code>, nada é salvo!"],
    ["    return jsonify({\n        'message': \"Livro cadastrado com sucesso!\",\n        'livro': {\n            'titulo': titulo,\n            'autor': autor,\n            'ano_publicacao': ano_publicacao\n        }\n    }), 201\n\n", "201 Created", "Devolve a mensagem e o livro, com o código <b>201</b>: \"criado\". ✅"]
  ];
var C4 = [
    ["@app.route('/livros/<int:id>', methods=['PUT'])\ndef editar_livro(id):\n    cursor = con.cursor()\n", "A rota PUT", "<b>PUT /livros/2</b>: editar o livro 2. O id vem da URL, como na aula 7."],
    ["    cursor.execute(\"SELECT id_livro, titulo, autor, ano_publicacao \"\n                   \"FROM livros WHERE id_livro = ?\", (id,))\n    livro_data = cursor.fetchone()\n\n", "Buscar", "<code>fetchone()</code>: um livro só, ou <b>None</b>."],
    ["    if not livro_data:\n        cursor.close()\n        return jsonify({\"error\": \"Livro não encontrado\"}), 404\n\n", "404", "Não achou? Devolve JSON com <b>404</b>: \"não encontrado\"."],
    ["    data = request.get_json()\n    titulo = data.get('titulo')\n    autor = data.get('autor')\n    ano_publicacao = data.get('ano_publicacao')\n\n", "Ler o JSON", "Os dados novos chegam no corpo, em JSON."],
    ["    cursor.execute(\"UPDATE livros SET titulo = ?, autor = ?, \"\n                   \"ano_publicacao = ? WHERE id_livro = ?\",\n                   (titulo, autor, ano_publicacao, id))\n    con.commit()\n    cursor.close()\n\n", "UPDATE + commit", "Com <b>WHERE</b>, sempre! 4 <code>?</code> e 4 valores."],
    ["    return jsonify({\n        'message': \"Livro atualizado com sucesso!\",\n        'livro': {\n            'id_livro': id,\n            'titulo': titulo,\n            'autor': autor,\n            'ano_publicacao': ano_publicacao\n        }\n    })\n\n", "Resposta", "Sem número no final = <b>200 OK</b>. ✅"]
  ];
var C5 = [
    ["@app.route('/livros/<int:id>', methods=['DELETE'])\ndef deletar_livro(id):\n    cursor = con.cursor()\n\n", "A rota DELETE", "Agora existe um método só para apagar: <b>DELETE /livros/2</b>. Nada de form com POST!"],
    ["    cursor.execute(\"SELECT 1 FROM livros WHERE ID_LIVRO = ?\", (id,))\n    if not cursor.fetchone():\n        cursor.close()\n        return jsonify({\"error\": \"Livro não encontrado\"}), 404\n\n", "Existe?", "Confere antes de apagar. Não existe? <b>404</b>."],
    ["    cursor.execute(\"DELETE FROM livros WHERE ID_LIVRO = ?\", (id,))\n    con.commit()\n    cursor.close()\n\n", "DELETE + commit", "O mesmo DELETE da aula 8, com WHERE."],
    ["    return jsonify({\n        'message': \"Livro excluído com sucesso!\",\n        'id_livro': id\n    })\n\n", "Resposta", "Pronto: a API da biblioteca tem <b>GET, POST, PUT e DELETE</b>! 🎉"]
  ];
var junta = (...ps) => ps.map(s => s.map(p => p[0]).join("")).join("");
var RUN = C1[3][0], C1sem = C1.slice(0, 3);
/* view.py depois do MVC (aula 10) */
var V0 = [
  ["from flask import Flask, jsonify, request\nfrom main import app, con  # Importando o app e a conexão do banco do main.py\nfrom models import listar_livros  # a função do Model\n\n", "Imports", ""],
  ["@app.route('/livro', methods=['GET'])\ndef livro():\n    try:\n        livros_dic = listar_livros()  # o Model busca no banco\n        return jsonify(mensagem='Lista de Livros', livros=livros_dic)\n\n    except Exception as e:\n        return jsonify(mensagem=f\"Erro ao consultar o banco de dados: {e}\"), 500\n\n", "GET", ""]
];
