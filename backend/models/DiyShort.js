module.exports = (sequelize, DataTypes) => {
  const DiyShort = sequelize.define(
    "DiyShort",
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
      views: {
        type: DataTypes.STRING,
        defaultValue: "0 views",
      },
      likes: {
        type: DataTypes.STRING,
        defaultValue: "0 likes",
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        defaultValue: true,
      },
    },
    {
      tableName: "diy_shorts",
      timestamps: true,
    }
  );
  return DiyShort;
};
