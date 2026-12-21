from sqlalchemy import Column, Integer, Float, String, Date, ForeignKey, Time, Boolean, Text
from sqlalchemy.orm import declarative_base, relationship, backref

Base = declarative_base()

class UnidadeMedida(Base):
    __tablename__ = "unidade_medida"

    id    = Column(Integer, primary_key=True, autoincrement=True)
    sigla = Column(String, nullable=False)
    nome  = Column(String, nullable=True)

class CodigoMedida(Base):
    __tablename__ = "codigo_medida"

    id            = Column(Integer, primary_key=True, autoincrement=True)
    descricao     = Column(String, nullable=False)
    cd_pai        = Column(Integer, ForeignKey("codigo_medida.id"))
    id_unidade    = Column(Integer, ForeignKey("unidade_medida.id"))
    nome_exibicao = Column(String)

    unidade = relationship("UnidadeMedida")

    # Relacao auto-referenciada para navegar entre medida pai e medidas filhas.
    pai = relationship(
        "CodigoMedida",
        remote_side=[id],
        backref="filhos"
    )

class Checkin(Base):
    __tablename__ = "checkins"

    id        = Column(Integer, primary_key=True, autoincrement=True)
    date      = Column(Date, nullable=False)
    cd_medida = Column(Integer, ForeignKey("codigo_medida.id"), nullable=False)
    valor     = Column(Float, nullable=False)

class CodigoExercicio(Base):
    __tablename__ = "codigo_exercicio"

    id        = Column(Integer, primary_key=True, autoincrement=True)
    descricao = Column(String, nullable=False)
    cd_pai    = Column(Integer, ForeignKey("codigo_exercicio.id"), nullable=True)

    filhos    = relationship(
        "CodigoExercicio",
        backref="pai",
        foreign_keys=[cd_pai],
        remote_side="CodigoExercicio.id"
    )

class EntradaExercicio(Base):
    __tablename__ = "entrada_exercicio"

    id           = Column(Integer, primary_key=True, autoincrement=True)
    data         = Column(Date,    nullable=False)
    hora         = Column(Time,    nullable=False)
    cd_exercicio = Column(Integer, ForeignKey("codigo_exercicio.id"), nullable=False)
    duracao      = Column(Integer, nullable=True)
    esforco      = Column(Integer, nullable=True)   # 1-10

class CodigoGoal(Base):
    __tablename__ = "codigo_goals"

    id        = Column(Integer, primary_key=True, autoincrement=True)
    nome      = Column(String, nullable=False)
    cd_pai    = Column(Integer, ForeignKey("codigo_goals.id"), nullable=True)
    descricao = Column(String, nullable=True)

class EntradaGoal(Base):
    __tablename__ = "entrada_goals"

    id               = Column(Integer, primary_key=True, autoincrement=True)
    data             = Column(Date, nullable=False)
    cd_goal          = Column(Integer, ForeignKey("codigo_goals.id"), nullable=False)
    realizado_no_dia = Column(Boolean, nullable=False)

class Meta(Base):
    __tablename__ = "pontuacao_goal"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    data        = Column(Date, nullable=True)  # legacy: mês da meta ou data de início antiga
    data_inicio = Column(Date, nullable=True)
    data_fim    = Column(Date, nullable=True)
    tp_metrica  = Column(String, nullable=False)
    cd_goal     = Column(Integer, ForeignKey("codigo_goals.id"), nullable=False)
    valor_alvo  = Column('valor', Float, nullable=True)
    pts         = Column(Integer, nullable=True)
    cd_medida   = Column(Integer, ForeignKey("codigo_medida.id"), nullable=True)


class CodigoFinanca(Base):
    """Categorias hierárquicas (pai/filho). receita | despesa | investimento são nós raiz (cd_pai=NULL)."""
    __tablename__ = "codigo_financa"

    id        = Column(Integer, primary_key=True, autoincrement=True)
    nome      = Column(String, nullable=False)
    cd_pai    = Column(Integer, ForeignKey("codigo_financa.id"), nullable=True)

    filhos = relationship(
        "CodigoFinanca",
        backref="pai",
        foreign_keys=[cd_pai],
        remote_side="CodigoFinanca.id"
    )

class LancamentoFinanceiro(Base):
    """Receitas e despesas diárias."""
    __tablename__ = "lancamento_financeiro"

    id              = Column(Integer, primary_key=True, autoincrement=True)
    data            = Column(Date,    nullable=False)
    cd_financa      = Column(Integer, ForeignKey("codigo_financa.id"), nullable=False)
    valor           = Column(Float,   nullable=False)
    descricao       = Column(String,  nullable=True)
    forma_pagamento = Column(String,  nullable=True, default='debito')

    categoria = relationship("CodigoFinanca")

class OrcamentoFinanceiro(Base):
    """Orçamento mensal por grupo (categoria pai)."""
    __tablename__ = "orcamento_financeiro"

    id              = Column(Integer, primary_key=True, autoincrement=True)
    ano             = Column(Integer, nullable=False)
    mes             = Column(Integer, nullable=True)   # None = anual
    cd_financa      = Column(Integer, ForeignKey("codigo_financa.id"), nullable=False)
    valor_orcado    = Column(Float,   nullable=False)
    forma_pagamento = Column(String,  nullable=True)

    categoria = relationship("CodigoFinanca")

class SnapshotInvestimento(Base):
    """Saldo periódico de cada caixinha de investimento."""
    __tablename__ = "snapshot_investimento"

    id          = Column(Integer, primary_key=True, autoincrement=True)
    data        = Column(Date,    nullable=False)
    cd_financa  = Column(Integer, ForeignKey("codigo_financa.id"), nullable=False)
    saldo       = Column(Float,   nullable=False)

    categoria = relationship("CodigoFinanca")

class RelacionamentoDebitoInvestimento(Base):
    """Mapeia categorias de despesa para a caixinha de investimento que será debitada."""
    __tablename__ = "relacionamento_debito_investimento"

    cd_financa_origem       = Column(Integer, ForeignKey("codigo_financa.id"), primary_key=True)
    cd_financa_investimento = Column(Integer, ForeignKey("codigo_financa.id"), nullable=False)

    origem       = relationship("CodigoFinanca", foreign_keys=[cd_financa_origem])
    investimento = relationship("CodigoFinanca", foreign_keys=[cd_financa_investimento])

class RelacionamentoLancamentoViagem(Base):
    """Vincula um lançamento a uma viagem (1-para-1: cada lançamento pertence a no máximo uma viagem)."""
    __tablename__ = "relacionamento_lancamento_viagem"

    cd_lancamento = Column(Integer, ForeignKey("lancamento_financeiro.id"), primary_key=True)
    nome_viagem   = Column(String, nullable=False)

    lancamento = relationship("LancamentoFinanceiro", backref="viagem")

class Planner2027(Base):
    __tablename__ = "planner_2027"

    id    = Column(Integer, primary_key=True, default=1)
    state = Column(Text, nullable=False)

