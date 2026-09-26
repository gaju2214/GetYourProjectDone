module.exports = (sequelize, DataTypes) => {
  const Tutorial = sequelize.define(
    "Tutorial",
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      youtubeId: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      category: {
        type: DataTypes.STRING,
        allowNull: false,
      },
      duration: {
        type: DataTypes.STRING,
        defaultValue: "10:00",
      },
      views: {
        type: DataTypes.STRING,
        defaultValue: "0 views",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "tutorials",
      timestamps: true,
    }
  );
  return Tutorial;
};
