-- phpMyAdmin SQL Dump
-- version 5.2.1
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1
-- Tempo de geração: 12/10/2026 às 23:03
-- Versão do servidor: 10.4.32-MariaDB
-- Versão do PHP: 8.2.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `book_senai`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `cliente`
--

CREATE TABLE `cliente` (
  `id` int(11) NOT NULL,
  `nome` varchar(100) NOT NULL,
  `cpf` varchar(14) NOT NULL,
  `telefone` varchar(20) NOT NULL,
  `situacao` varchar(15) DEFAULT 'regular'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `cliente`
--

INSERT INTO `cliente` (`id`, `nome`, `cpf`, `telefone`, `situacao`) VALUES
(2, 'Sandra', '12345678911', '21987788766', 'regular'),
(3, 'Junior ', '12345678900', '21987788765', 'regular'),
(4, 'Pedro', '12345678511', '21987788767', 'regular'),
(5, 'Luísa', '12345678512', '21987788768', 'regular'),
(6, 'Lili', '12345678513', '21987788769', 'regular'),
(7, 'Gato', '12345678514', '21987788770', 'regular');

-- --------------------------------------------------------

--
-- Estrutura para tabela `emprestimo`
--

CREATE TABLE `emprestimo` (
  `protocolo` int(11) NOT NULL,
  `data_inicio` datetime NOT NULL,
  `data_prevista` datetime NOT NULL,
  `status` varchar(20) DEFAULT 'em aberto',
  `id_cliente` int(11) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `emprestimo`
--

INSERT INTO `emprestimo` (`protocolo`, `data_inicio`, `data_prevista`, `status`, `id_cliente`) VALUES
(1, '2026-10-12 00:00:00', '2026-10-27 00:00:00', 'em aberto', 2),
(2, '2026-10-12 00:00:00', '2026-10-27 00:00:00', 'em aberto', 3),
(3, '2026-10-12 00:00:00', '2026-10-27 00:00:00', 'em aberto', 4);

-- --------------------------------------------------------

--
-- Estrutura para tabela `item_emprestimo`
--

CREATE TABLE `item_emprestimo` (
  `id_item` int(11) NOT NULL,
  `isbn` varchar(13) NOT NULL,
  `protocolo` int(11) NOT NULL,
  `quantidade` int(11) DEFAULT 1
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `item_emprestimo`
--

INSERT INTO `item_emprestimo` (`id_item`, `isbn`, `protocolo`, `quantidade`) VALUES
(1, '0000000000001', 1, 1),
(2, '0000000000002', 1, 1),
(3, '0000000000004', 2, 2),
(4, '0000000000005', 2, 1),
(5, '0000000000005', 3, 2);

-- --------------------------------------------------------

--
-- Estrutura para tabela `livro`
--

CREATE TABLE `livro` (
  `isbn` varchar(13) NOT NULL,
  `titulo` varchar(50) NOT NULL,
  `autor` varchar(100) NOT NULL,
  `ano_publi` varchar(12) NOT NULL,
  `qtd_disponivel` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

--
-- Despejando dados para a tabela `livro`
--

INSERT INTO `livro` (`isbn`, `titulo`, `autor`, `ano_publi`, `qtd_disponivel`) VALUES
('0000000000001', 'Dom Casmurro', 'Machado de Assis', '1899', 4),
('0000000000002', 'Memórias Póstumas de Brás Cubas', 'Machado de Assis', '1881', 3),
('0000000000003', 'O Cortiço', 'Aluísio Azevedo', '1890', 6),
('0000000000004', 'Vidas Secas', 'Graciliano Ramos', '1938', 1),
('0000000000005', 'Capitães da Areia', 'Jorge Amado', '1937', 4),
('0000000000006', 'A Hora da Estrela', 'Clarice Lispector', '1977', 2),
('0000000000007', 'A Revolução dos Bichos', 'George Orwell', '1945', 8),
('0000000000008', '1984', 'George Orwell', '1949', 4);

--
-- Índices para tabelas despejadas
--

--
-- Índices de tabela `cliente`
--
ALTER TABLE `cliente`
  ADD PRIMARY KEY (`id`);

--
-- Índices de tabela `emprestimo`
--
ALTER TABLE `emprestimo`
  ADD PRIMARY KEY (`protocolo`),
  ADD KEY `id_cliente` (`id_cliente`);

--
-- Índices de tabela `item_emprestimo`
--
ALTER TABLE `item_emprestimo`
  ADD PRIMARY KEY (`id_item`),
  ADD KEY `isbn` (`isbn`),
  ADD KEY `protocolo` (`protocolo`);

--
-- Índices de tabela `livro`
--
ALTER TABLE `livro`
  ADD PRIMARY KEY (`isbn`);

--
-- AUTO_INCREMENT para tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `cliente`
--
ALTER TABLE `cliente`
  MODIFY `id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=8;

--
-- AUTO_INCREMENT de tabela `emprestimo`
--
ALTER TABLE `emprestimo`
  MODIFY `protocolo` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=4;

--
-- AUTO_INCREMENT de tabela `item_emprestimo`
--
ALTER TABLE `item_emprestimo`
  MODIFY `id_item` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=6;

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `emprestimo`
--
ALTER TABLE `emprestimo`
  ADD CONSTRAINT `emprestimo_ibfk_1` FOREIGN KEY (`id_cliente`) REFERENCES `cliente` (`id`);

--
-- Restrições para tabelas `item_emprestimo`
--
ALTER TABLE `item_emprestimo`
  ADD CONSTRAINT `item_emprestimo_ibfk_1` FOREIGN KEY (`isbn`) REFERENCES `livro` (`isbn`),
  ADD CONSTRAINT `item_emprestimo_ibfk_2` FOREIGN KEY (`protocolo`) REFERENCES `emprestimo` (`protocolo`);
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
