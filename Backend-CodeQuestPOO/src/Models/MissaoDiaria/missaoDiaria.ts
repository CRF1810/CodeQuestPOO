import {
    Table, Column, Model, DataType,
} from "sequelize-typescript";

@Table({ tableName: "missoes_diarias", timestamps: false })
export default class MissaoDiaria extends Model {

    @Column({ primaryKey: true, autoIncrement: true, type: DataType.INTEGER })
    declare id: number;

    @Column({ allowNull: true, type: DataType.TEXT })
    declare descricao: string | null;

    @Column({ allowNull: true, type: DataType.INTEGER })
    declare objetivo: number | null;

    @Column({ allowNull: true, type: DataType.INTEGER })
    declare recompensa_xp: number | null;

    @Column({ allowNull: false, type: DataType.STRING(40) })
    declare metrica: string;
}
